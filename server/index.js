require('dotenv').config();
const fastify = require('fastify');
const fastifyCors = require('@fastify/cors');
const fastifyJwt = require('fastify-jwt');
const fastifySensible = require('fastify-sensible');
const swagger = require('@fastify/swagger');
const swaggerUI = require('@fastify/swagger-ui');
const { Pool } = require('pg');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const bcrypt = require('bcrypt');
const PDFDocument = require('pdfkit');

const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'devsecret';

// DB
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function buildServer() {
  const app = fastify({ logger: true });
  app.register(fastifyCors, { origin: true });
  app.register(fastifySensible);
  app.register(fastifyJwt, { secret: JWT_SECRET });

  // Swagger
  app.register(swagger, {
    exposeRoute: true,
    openapi: {
      info: {
        title: 'Inventario + Facturación API',
        version: '1.0.0',
        description: 'Productos, clientes, facturas, cuentas por cobrar/pagar, login JWT.'
      },
      servers: [{ url: 'http://localhost:3001' }],
      components: {
        securitySchemes: {
          bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
        }
      }
    },
  });
  app.register(swaggerUI, {
    routePrefix: '/docs',
    uiConfig: { docExpansion: 'list', deepLinking: true, tryItOutEnabled: true },
  });

  app.decorate('authenticate', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      return reply.unauthorized();
    }
  });

  // Auth
  app.post('/login', {
    schema: { tags: ['Auth'] },
  }, async (req, reply) => {
    const { email, password } = req.body || {};
    if (!email || !password) return reply.badRequest('email and password required');
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return reply.unauthorized('Invalid credentials');
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return reply.unauthorized('Invalid credentials');
    const token = app.jwt.sign({ sub: user.id, role: user.role, email: user.email });
    return { token };
  });

  // Products
  app.get('/products', {
    preHandler: [app.authenticate],
    schema: { tags: ['Products'], security: [{ bearerAuth: [] }] },
  }, async () => {
    return prisma.product.findMany();
  });

  app.post('/products', {
    preHandler: [app.authenticate],
    schema: { tags: ['Products'], security: [{ bearerAuth: [] }] },
  }, async (req, reply) => {
    const { name, sku, stock = 0, reorderThreshold = 0, cost, price } = req.body || {};
    if (!name || !sku || cost == null || price == null) return reply.badRequest('name, sku, cost, price required');
    const product = await prisma.product.create({
      data: { name, sku, stock: Number(stock), reorderThreshold: Number(reorderThreshold), cost, price },
    });
    return product;
  });

  app.put('/products/:id', {
    preHandler: [app.authenticate],
    schema: { tags: ['Products'], security: [{ bearerAuth: [] }] },
  }, async (req, reply) => {
    const id = Number(req.params.id);
    const { name, sku, stock, reorderThreshold, cost, price } = req.body || {};
    const product = await prisma.product.update({
      where: { id },
      data: { name, sku, stock, reorderThreshold, cost, price },
    });
    return product;
  });

  app.delete('/products/:id', {
    preHandler: [app.authenticate],
    schema: { tags: ['Products'], security: [{ bearerAuth: [] }] },
  }, async (req) => {
    const id = Number(req.params.id);
    await prisma.product.delete({ where: { id } });
    return { ok: true };
  });

  // Customers
  app.get('/customers', {
    preHandler: [app.authenticate],
    schema: { tags: ['Customers'], security: [{ bearerAuth: [] }] },
  }, async () => {
    return prisma.customer.findMany();
  });

  app.post('/customers', {
    preHandler: [app.authenticate],
    schema: { tags: ['Customers'], security: [{ bearerAuth: [] }] },
  }, async (req, reply) => {
    const { name, type, creditLimit, contactInfo } = req.body || {};
    if (!name || !type) return reply.badRequest('name and type required');
    const customer = await prisma.customer.create({
      data: { name, type, creditLimit, contactInfo },
    });
    return customer;
  });

  // Invoices
  app.post('/invoices', {
    preHandler: [app.authenticate],
    schema: { tags: ['Invoices'], security: [{ bearerAuth: [] }] },
  }, async (req, reply) => {
    const { customerId, dueDate, items = [], tax = 0 } = req.body || {};
    if (!customerId || !Array.isArray(items) || items.length === 0) return reply.badRequest('customerId and items required');

    const productIds = items.map((i) => i.productId);
    const products = await prisma.product.findMany({ where: { id: { in: productIds } } });
    const map = new Map(products.map((p) => [p.id, p]));

    let subtotal = 0;
    for (const item of items) {
      const p = map.get(item.productId);
      if (!p) return reply.badRequest(`Product ${item.productId} not found`);
      if (p.stock < item.quantity) return reply.badRequest(`Not enough stock for product ${p.id}`);
      subtotal += Number(item.unitPrice ?? p.price) * Number(item.quantity);
    }
    const totalTax = Number(tax);
    const total = subtotal + totalTax;

    const invoice = await prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.create({
        data: {
          customerId,
          status: 'ISSUED',
          dueDate: dueDate ? new Date(dueDate) : null,
          subtotal,
          tax: totalTax,
          total,
          items: {
            create: items.map((it) => ({
              productId: it.productId,
              quantity: Number(it.quantity),
              unitPrice: Number(it.unitPrice ?? map.get(it.productId).price),
            })),
          },
        },
        include: { items: true },
      });

      // decrement stock
      for (const it of items) {
        await tx.product.update({
          where: { id: it.productId },
          data: { stock: { decrement: Number(it.quantity) } },
        });
      }

      // receivable
      await tx.receivable.create({
        data: {
          invoiceId: inv.id,
          amountDue: total,
          dueDate: dueDate ? new Date(dueDate) : null,
          status: 'PENDING',
        },
      });

      return inv;
    });

    return invoice;
  });

  app.get('/invoices', {
    preHandler: [app.authenticate],
    schema: { tags: ['Invoices'], security: [{ bearerAuth: [] }] },
  }, async () => {
    return prisma.invoice.findMany({ include: { items: true, customer: true, receivable: true } });
  });

  // Payables
  app.get('/payables', {
    preHandler: [app.authenticate],
    schema: { tags: ['Payables'], security: [{ bearerAuth: [] }] },
  }, async () => prisma.payable.findMany());

  app.post('/payables', {
    preHandler: [app.authenticate],
    schema: { tags: ['Payables'], security: [{ bearerAuth: [] }] },
  }, async (req, reply) => {
    const { vendor, description, amount, dueDate, status } = req.body || {};
    if (!vendor || amount == null) return reply.badRequest('vendor and amount required');
    const payable = await prisma.payable.create({ data: { vendor, description, amount, dueDate, status } });
    return payable;
  });

  // Alerts: low stock & overdue
  app.get('/alerts', {
    preHandler: [app.authenticate],
    schema: { tags: ['Alerts'], security: [{ bearerAuth: [] }] },
  }, async () => {
    const lowStock = await prisma.product.findMany({ where: { stock: { lte: prisma.product.fields.reorderThreshold } } });
    const now = new Date();
    const overdueReceivables = await prisma.receivable.findMany({ where: { status: 'PENDING', dueDate: { lte: now } } });
    const overduePayables = await prisma.payable.findMany({ where: { status: 'PENDING', dueDate: { lte: now } } });
    return { lowStock, overdueReceivables, overduePayables };
  });

  // PDF export (simplified)
  app.get('/invoices/:id/pdf', {
    preHandler: [app.authenticate],
    schema: { tags: ['Invoices'], security: [{ bearerAuth: [] }] },
  }, async (req, reply) => {
    const id = Number(req.params.id);
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { items: { include: { product: true } }, customer: true },
    });
    if (!invoice) return reply.notFound('Invoice not found');

    const doc = new PDFDocument();
    reply.type('application/pdf');
    reply.header('Content-Disposition', `attachment; filename=invoice-${id}.pdf`);
    doc.pipe(reply.raw);

    doc.fontSize(18).text(`Factura #${invoice.id}`);
    doc.text(`Cliente: ${invoice.customer.name}`);
    doc.text(`Estado: ${invoice.status}`);
    doc.text(`Total: ${invoice.total}`);
    doc.moveDown();
    doc.text('Items:');
    invoice.items.forEach((it) => {
      doc.text(`- ${it.product.name} x${it.quantity} @ ${it.unitPrice}`);
    });

    doc.end();
  });

  app.get('/health', async () => ({ ok: true }));

  return app;
}

buildServer()
  .then((app) => app.listen({ port: PORT, host: '0.0.0.0' }))
  .then(() => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
