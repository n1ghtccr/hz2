const DB_URL = "";
const API_KEY = "";

window.addEventListener("load", async () => {
  await getProducts();
  renderProducts();
  setupEventListeners();
});

const productsList = document.getElementById("products");

let products = [];
let cart = [];

function renderProducts() {
  productsList.innerHTML = '';
  
  products.forEach((product) => {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const buyBtn = document.createElement('button');
    buyBtn.type = 'button';
    buyBtn.textContent = 'Add to Cart';
    buyBtn.onclick = () => addToCart(product);
    
    card.innerHTML = `
      <img src="${product.img}" alt="${product.name}">
      <h3>${product.name}</h3>
      <p class="desc">${product.description}</p>
      <p class="price">$${product.price}</p>
    `;
    
    card.appendChild(buyBtn);
    productsList.appendChild(card);
  });
}

function addToCart(product) {
  const existingItem = cart.find(item => item._id === product._id);
  if (existingItem) {
    existingItem.quantity++;
  } else {
    cart.push({ ...product, quantity: 1 });
  }
  updateCartCount();
}

function updateCartCount() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartBtn = document.getElementById('cart');
  if (cartBtn) {
    cartBtn.setAttribute('data-count', count);
  }
}

function setupEventListeners() {
  const cartBtn = document.getElementById('cart');
  const adminBtn = document.getElementById('adminpage');
  
  if (cartBtn) {
    cartBtn.addEventListener('click', openCartModal);
  }
  
  if (adminBtn) {
    adminBtn.addEventListener('click', openAdminModal);
  }
}

function openCartModal() {
  const modal = document.getElementById('cart-modal');
  if (modal) {
    modal.classList.add('open');
    renderCartItems();
  }
}

function closeCartModal() {
  const modal = document.getElementById('cart-modal');
  if (modal) {
    modal.classList.remove('open');
  }
}

function renderCartItems() {
  const cartItems = document.getElementById('cart-items');
  const cartTotal = document.getElementById('cart-total');
  
  if (!cartItems) return;
  
  if (cart.length === 0) {
    cartItems.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
    if (cartTotal) cartTotal.textContent = '$0.00';
    return;
  }
  
  cartItems.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img src="${item.img}" alt="${item.name}">
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <p class="cart-item-price">$${item.price}</p>
      </div>
      <div class="cart-item-quantity">
        <button class="qty-btn" onclick="updateQuantity('${item._id}', -1)">-</button>
        <span>${item.quantity}</span>
        <button class="qty-btn" onclick="updateQuantity('${item._id}', 1)">+</button>
      </div>
      <p class="cart-item-total">$${(item.price * item.quantity).toFixed(2)}</p>
      <button class="remove-btn" onclick="removeFromCart('${item._id}')">×</button>
    </div>
  `).join('');
  
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  if (cartTotal) cartTotal.textContent = `$${total.toFixed(2)}`;
}

function updateQuantity(productId, change) {
  const item = cart.find(item => item._id === productId);
  if (item) {
    item.quantity += change;
    if (item.quantity <= 0) {
      removeFromCart(productId);
    } else {
      updateCartCount();
      renderCartItems();
    }
  }
}

function removeFromCart(productId) {
  cart = cart.filter(item => item._id !== productId);
  updateCartCount();
  renderCartItems();
}

function openAdminModal() {
  const modal = document.getElementById('admin-modal');
  if (modal) {
    modal.classList.add('open');
    renderAdminProducts();
  }
}

function closeAdminModal() {
  const modal = document.getElementById('admin-modal');
  if (modal) {
    modal.classList.remove('open');
    hideForm();
  }
}

function renderAdminProducts() {
  const list = document.getElementById('admin-products-list');
  if (!list) return;
  
  list.innerHTML = products.map(product => `
    <div class="admin-product-item">
      <img src="${product.img}" alt="${product.name}">
      <div class="admin-product-info">
        <h4>${product.name}</h4>
        <p>$${product.price}</p>
      </div>
      <div class="admin-product-actions">
        <button class="edit-btn" onclick="editProduct('${product._id}')">Edit</button>
        <button class="delete-btn" onclick="deleteProduct('${product._id}')">Delete</button>
      </div>
    </div>
  `).join('');
}

function showAddForm() {
  document.getElementById('form-title').textContent = 'Add New Product';
  document.getElementById('product-id').value = '';
  document.getElementById('product-name').value = '';
  document.getElementById('product-desc').value = '';
  document.getElementById('product-img').value = '';
  document.getElementById('product-price').value = '';
  document.getElementById('product-form').style.display = 'block';
  document.getElementById('admin-products-list').style.display = 'none';
}

function hideForm() {
  document.getElementById('product-form').style.display = 'none';
  document.getElementById('admin-products-list').style.display = 'grid';
}

function editProduct(id) {
  const product = products.find(p => p._id === id);
  if (!product) return;
  
  document.getElementById('form-title').textContent = 'Edit Product';
  document.getElementById('product-id').value = product._id;
  document.getElementById('product-name').value = product.name;
  document.getElementById('product-desc').value = product.description;
  document.getElementById('product-img').value = product.img;
  document.getElementById('product-price').value = product.price;
  
  document.getElementById('product-form').style.display = 'block';
  document.getElementById('admin-products-list').style.display = 'none';
}

async function saveProduct() {
  const id = document.getElementById('product-id').value;
  const name = document.getElementById('product-name').value;
  const description = document.getElementById('product-desc').value;
  const img = document.getElementById('product-img').value;
  const price = parseFloat(document.getElementById('product-price').value);
  
  const productData = { name, description, img, price };
  
  try {
    if (id) {
      await updateProduct(id, productData);
    } else {
      await createProduct(productData);
    }
    
    await getProducts();
    renderProducts();
    renderAdminProducts();
    hideForm();
  } catch (error) {
    console.error('Error saving product:', error);
    alert('Failed to save product');
  }
}

async function createProduct(productData) {
  const res = await fetch(DB_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-apikey': API_KEY,
    },
    body: JSON.stringify(productData),
  });
  
  if (!res.ok) {
    throw new Error('Failed to create product');
  }
  
  return await res.json();
}

async function updateProduct(id, productData) {
  const res = await fetch(`${DB_URL}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-apikey': API_KEY,
    },
    body: JSON.stringify(productData),
  });
  
  if (!res.ok) {
    throw new Error('Failed to update product');
  }
  
  return await res.json();
}

async function deleteProduct(id) {
  if (!confirm('Are you sure you want to delete this product?')) {
    return;
  }
  
  try {
    const res = await fetch(`${DB_URL}/${id}`, {
      method: 'DELETE',
      headers: {
        'x-apikey': API_KEY,
      },
    });
    
    if (!res.ok) {
      throw new Error('Failed to delete product');
    }
    
    await getProducts();
    renderProducts();
    renderAdminProducts();
  } catch (error) {
    console.error('Error deleting product:', error);
    alert('Failed to delete product');
  }
}

function startCheckout() {
  const cartModal = document.getElementById('cart-modal');
  const checkoutModal = document.getElementById('checkout-modal');
  
  if (cartModal) cartModal.classList.remove('open');
  if (checkoutModal) checkoutModal.classList.add('open');
  
  renderReceipt();
}

function renderReceipt() {
  const receiptItems = document.getElementById('receipt-items');
  const receiptTotal = document.getElementById('receipt-total');
  
  if (!receiptItems) return;
  
  receiptItems.innerHTML = cart.map(item => `
    <div class="receipt-item">
      <span>${item.name} x${item.quantity}</span>
      <span>$${(item.price * item.quantity).toFixed(2)}</span>
    </div>
  `).join('');
  
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  if (receiptTotal) receiptTotal.textContent = `$${total.toFixed(2)}`;
}

function completeOrder() {
  const cardNumber = document.getElementById('card-number').value;
  const cardExpiry = document.getElementById('card-expiry').value;
  const cardCvv = document.getElementById('card-cvv').value;
  
  if (!cardNumber || !cardExpiry || !cardCvv) {
    alert('Please fill in all card details');
    return;
  }
  
  alert('Order placed successfully! Thank you for your purchase.');
  cart = [];
  updateCartCount();
  closeCheckoutModal();
}

function closeCheckoutModal() {
  const modal = document.getElementById('checkout-modal');
  if (modal) {
    modal.classList.remove('open');
  }
}

async function getProducts() {
  try {
    const res = await fetch(DB_URL, {
      method: "GET",
      headers: {
        "x-apikey": API_KEY,
      },
    });
    const data = await res.json();
    products = data;
  } catch (error) {
    console.error("Error:", error);
  }
}
