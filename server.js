// server.js
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// ---------------------
// Ensure uploads dir exists
// ---------------------
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

// ---------------------
// Middleware
// ---------------------
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/public', express.static(path.join(__dirname, 'public'))); // CSS/JS/images
app.use('/uploads', express.static(UPLOAD_DIR));                     // uploaded images

// ---------------------
// MongoDB connection
// ---------------------
mongoose.connect('mongodb://127.0.0.1:27017/artistgradeDB', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB Connected'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// ---------------------
// Product Schema
// ---------------------
const ProductSchema = new mongoose.Schema({
  name: String,
  category: String,
  price: Number,
  stock: Number,
  image: String
}, { timestamps: true });

const Product = mongoose.model('Product', ProductSchema);

// ---------------------
// Multer config for file uploads
// ---------------------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// ---------------------
// FRONTEND ROUTES (HTML Pages)
// ---------------------
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'views/pages/index.html')));
app.get('/about', (req, res) => res.sendFile(path.join(__dirname, 'views/pages/about.html')));
app.get('/contactus', (req, res) => res.sendFile(path.join(__dirname, 'views/pages/contactus.html')));
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, 'views/pages/login.html')));
app.get('/shop', (req, res) => res.sendFile(path.join(__dirname, 'views/pages/shop.html')));
app.get('/product_details', (req, res) => res.sendFile(path.join(__dirname, 'views/pages/product_details.html')));
app.get('/register', (req, res) => res.sendFile(path.join(__dirname, 'views/pages/reg.html')));

// Admin panel
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'views/pages/Admin/dashboard.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'views/pages/Admin/dashboard.html')));
app.get('/products', (req, res) => res.sendFile(path.join(__dirname, 'views/pages/Admin/products.html')));
app.get('/orders', (req, res) => res.sendFile(path.join(__dirname, 'views/pages/Admin/orders.html')));
app.get('/users', (req, res) => res.sendFile(path.join(__dirname, 'views/pages/Admin/users.html')));

// ---------------------
// API ROUTES (CRUD for Products)
// ---------------------

// GET all products
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error fetching products' });
  }
});

// GET single product
app.get('/api/products/:id', async (req, res) => {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ message: 'Not found' });
    res.json(p);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error' });
  }
});

// CREATE product (with image)
app.post('/api/products', upload.single('image'), async (req, res) => {
  try {
    const { name, category, price, stock } = req.body;
    if (!req.file) return res.status(400).json({ message: 'Image required' });

    const imagePath = `/uploads/${path.basename(req.file.path)}`;
    const product = new Product({
      name, category,
      price: Number(price || 0),
      stock: Number(stock || 0),
      image: imagePath
    });
    await product.save();
    res.json({ message: 'Product created', product });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error creating product' });
  }
});

// UPDATE product
app.put('/api/products/:id', upload.single('image'), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Not found' });

    const { name, category, price, stock } = req.body;
    if (name !== undefined) product.name = name;
    if (category !== undefined) product.category = category;
    if (price !== undefined) product.price = Number(price);
    if (stock !== undefined) product.stock = Number(stock);

    if (req.file) {
      if (product.image) {
        const oldPath = path.join(__dirname, product.image);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      product.image = `/uploads/${path.basename(req.file.path)}`;
    }

    await product.save();
    res.json({ message: 'Product updated', product });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error updating product' });
  }
});

// DELETE product
app.delete('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Not found' });

    if (product.image) {
      const imgPath = path.join(__dirname, product.image);
      if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
    }

    await Product.deleteOne({ _id: req.params.id });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error deleting product' });
  }
});

// ---------------------
// Start Server
// ---------------------
app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));
