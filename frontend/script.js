// FastAPI সার্ভার (http://127.0.0.1:8000) থেকে পেজ খুললে "/fruits" কাজ করে।
// Live Server দিয়ে খুললে ব্যবহার করুন: "http://127.0.0.1:8000/fruits"
const API_URL = "/fruits";


// ==========================================
// PART 1: API functions
// ==========================================

async function request(url, options = {}) {
    const response = await fetch(url, options);

    if (!response.ok) {
        let error = {};
        try { error = await response.json(); } catch (e) { /* no JSON body */ }
        throw new Error(getErrorText(error));
    }
    if (response.status === 204) return null;   // 204 = সফল, ফেরত দেওয়ার কিছু নেই (delete)
    return response.json();
}

function jsonOptions(method, body) {
    return {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    };
}

// READ (all)   GET /fruits?search=..&category=..
function getFruits(filters = {}) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
        if (value) params.set(key, value);   // খালি ফিল্টার বাদ
    }
    const query = params.toString();
    return request(query ? `${API_URL}?${query}` : API_URL);
}

// READ (one)   GET /fruits/{sku}
function getFruit(sku) {
    return request(`${API_URL}/${encodeURIComponent(sku)}`);
}

// CREATE       POST /fruits
function createFruit(data) {
    return request(API_URL, jsonOptions("POST", data));
}

// UPDATE       PATCH /fruits/{sku}
function updateFruit(sku, data) {
    return request(`${API_URL}/${encodeURIComponent(sku)}`, jsonOptions("PATCH", data));
}

// DELETE       DELETE /fruits/{sku}
function deleteFruit(sku) {
    return request(`${API_URL}/${encodeURIComponent(sku)}`, { method: "DELETE" });
}

// SUMMARY      GET /fruits/summary
function getSummary() {
    return request(`${API_URL}/summary`);
}


// ==========================================
// PART 2: Page functions
// ==========================================

// কোন SKU এডিট হচ্ছে তা মনে রাখে (null মানে নতুন ফল যোগ হচ্ছে)
let editingSku = null;


// ---------- টেবিল ও summary কার্ড দেখানো ----------
async function loadFruits() {
    try {
        const fruits = await getFruits({
            search: document.getElementById("search").value.trim(),
            category: document.getElementById("category-filter").value,
        });
        showFruits(fruits);

        const s = await getSummary();
        document.getElementById("stat-total").innerText = s.total_fruits;
        document.getElementById("stat-value").innerText = s.total_value.toFixed(2);
        document.getElementById("stat-low").innerText = s.low_stock_count;
    } catch (error) {
        showMessage("Could not load fruits: " + error.message, "danger");
    }
}

function showFruits(fruits) {
    const table = document.getElementById("fruit-table");
    document.getElementById("total").innerText = fruits.length + " fruits";

    if (fruits.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="10" class="text-center text-muted py-4">
                    No fruits found. Add one using the form above.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = fruits.map(f => `
        <tr>
            <td>${esc(f.sku)}</td>
            <td>${esc(f.name)}</td>
            <td>${esc(f.category)}</td>
            <td>${esc(f.origin)}</td>
            <td>${f.quantity_kg}</td>
            <td>${f.price_per_kg}</td>
            <td>${f.reorder_level}</td>
            <td><strong>${f.total_value}</strong></td>
            <td><span class="badge ${getBadgeColor(f.status)}">${esc(f.status)}</span></td>
            <td class="text-nowrap">
                <button class="btn btn-warning btn-sm" data-action="edit" data-sku="${esc(f.sku)}">Edit</button>
                <button class="btn btn-danger btn-sm" data-action="delete" data-sku="${esc(f.sku)}">Delete</button>
            </td>
        </tr>
    `).join("");
}


// ---------- ফর্ম submit → createFruit() বা updateFruit() ----------
async function handleSubmit(event) {
    event.preventDefault();   // পেজ রিলোড বন্ধ করে

    const data = {
        name: document.getElementById("name").value,
        category: document.getElementById("category").value,
        origin: document.getElementById("origin").value,
        sku: document.getElementById("sku").value.trim(),
        quantity_kg: Number(document.getElementById("quantity").value),
        price_per_kg: Number(document.getElementById("price").value),
        reorder_level: Number(document.getElementById("reorder").value),
    };

    try {
        if (editingSku === null) {
            await createFruit(data);
            showMessage("Fruit added!", "success");
        } else {
            await updateFruit(editingSku, data);
            showMessage("Fruit updated!", "success");
        }
        resetForm();
        loadFruits();
    } catch (error) {
        showMessage("Error: " + error.message, "danger");
    }
}


// ---------- Edit বাটন → getFruit() তারপর ফর্ম পূরণ ----------
async function startEdit(sku) {
    try {
        const f = await getFruit(sku);

        document.getElementById("name").value = f.name;
        document.getElementById("category").value = f.category;
        document.getElementById("origin").value = f.origin;
        document.getElementById("sku").value = f.sku;
        document.getElementById("quantity").value = f.quantity_kg;
        document.getElementById("price").value = f.price_per_kg;
        document.getElementById("reorder").value = f.reorder_level;

        document.getElementById("sku").disabled = true;   // SKU বদলানো যায় না

        editingSku = sku;
        document.getElementById("form-title").innerText = "Edit Fruit (" + sku + ")";
        document.getElementById("submit-btn").innerText = "Update Fruit";
        document.getElementById("submit-btn").className = "btn btn-warning";
        document.getElementById("cancel-btn").classList.remove("d-none");

        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
        showMessage("Error: " + error.message, "danger");
    }
}


// ---------- Delete বাটন → deleteFruit() ----------
async function handleDelete(sku) {
    if (!confirm("Delete fruit " + sku + "?")) return;

    try {
        await deleteFruit(sku);
        showMessage("Fruit deleted!", "success");
        if (editingSku === sku) resetForm();
        loadFruits();
    } catch (error) {
        showMessage("Error: " + error.message, "danger");
    }
}


// ---------- ছোট helper ফাংশন ----------

// HTML এ বসানোর আগে লেখা নিরাপদ করে (XSS রোধ)
function esc(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// ফর্ম খালি করে "Add" মোডে ফেরে
function resetForm() {
    document.getElementById("fruit-form").reset();
    document.getElementById("sku").disabled = false;
    editingSku = null;
    document.getElementById("form-title").innerText = "Add New Fruit";
    document.getElementById("submit-btn").innerText = "Add Fruit";
    document.getElementById("submit-btn").className = "btn btn-success";
    document.getElementById("cancel-btn").classList.add("d-none");
}

// উপরে Bootstrap alert দেখায়। type = "success" (সবুজ) বা "danger" (লাল)
let messageTimer = null;
function showMessage(text, type) {
    clearTimeout(messageTimer);   // পুরোনো timer যেন নতুন বার্তা লুকিয়ে না ফেলে
    const box = document.getElementById("message");
    box.innerHTML = `<div class="alert alert-${type}" role="alert">${esc(text)}</div>`;
    messageTimer = setTimeout(() => { box.innerHTML = ""; }, 3000);
}

// স্ট্যাটাস অনুযায়ী badge এর রং
function getBadgeColor(status) {
    if (status === "In Stock") return "bg-success";
    if (status === "Low Stock") return "bg-warning text-dark";
    return "bg-danger";   // Out of Stock
}

// FastAPI এর error সহজ লেখায় রূপান্তর
function getErrorText(error) {
    if (!error.detail) return "Request failed";
    if (typeof error.detail === "string") return error.detail;
    // Validation error (যেমন price = 0)
    return error.detail.map(e => e.loc[e.loc.length - 1] + ": " + e.msg).join(", ");
}


// ---------- পেজের সাথে ফাংশন সংযোগ ----------
document.getElementById("fruit-form").addEventListener("submit", handleSubmit);

// টেবিলের সব বাটনের জন্য একটি listener (event delegation)
document.getElementById("fruit-table").addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const sku = button.dataset.sku;
    const action = button.dataset.action;
    if (action === "edit") startEdit(sku);
    if (action === "delete") handleDelete(sku);
});

// টাইপ করার ৩০০ms পর সার্চ চলে (প্রতি অক্ষরে API ডাকে না)
let searchTimer = null;
document.getElementById("search").addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadFruits, 300);
});

// ক্যাটাগরি ফিল্টার বদলালেই তালিকা রিফ্রেশ
document.getElementById("category-filter").addEventListener("change", loadFruits);

// পেজ খুললেই তালিকা লোড
loadFruits();