const express = require("express");
const mysql = require("mysql");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// DB
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "food"
});

db.connect(err => {
  if (err) console.log("DB Error:", err);
  else console.log("DB Connected");
});


// =======================
// REGISTER RIDER
// =======================
app.post("/register", (req, res) => {

  const { name, username, password,   } = req.body;

  if (!name || !username || !password) {
    return res.json({ success: false, message: "Missing fields" });
  }

  const role = "rider";


  const sql = `
    INSERT INTO users (name, username, password, role)
    VALUES (?, ?, ?, ?)
  `;

  db.query(sql,
    [name, username, password, role, ],
    (err, result) => {

      if (err) {
        console.log(err);
        return res.json({ success: false, message: err.message });
      }

      res.json({
        success: true,
        message: "Rider registered successfully"
      });
    }
  );
});


// =======================
// LOGIN
// =======================
app.post("/login", (req, res) => {

  const { username, password } = req.body;

  const sql = "SELECT * FROM users WHERE username=? AND password=?";

  db.query(sql, [username, password], (err, result) => {

    if (err) {
      return res.json({ success: false, message: err.message });
    }

    if (result.length > 0) {

      const user = result[0];

      // 🔥 BLOCK UNVERIFIED USERS HERE
      if (user.verified == 0 || user.verified == "pending") {
        return res.json({
          success: false,
          message: "Account not verified yet"
        });
      }

      return res.json({
        success: true,
        user: user
      });

    } else {
      res.json({
        success: false,
        message: "Invalid login"
      });
    }
  });
});
app.get("/user/:id", (req, res) => {

  const id = req.params.id;

  const sql = "SELECT name, email, contact, wallet FROM users WHERE id=?";

  db.query(sql, [id], (err, result) => {

    if (err) return res.json({ success: false });

    if (result.length > 0) {
      res.json(result[0]);
    } else {
      res.json(null);
    }
  });
});

// =======================
// GET AVAILABLE ORDERS
// =======================
app.get("/orders/available", (req, res) => {

  db.query(
    "SELECT * FROM orders WHERE rider_id IS NULL",
    (err, result) => {
      if (err) return res.json(err);
      res.json(result);
    }
  );
});


// =======================
// ASSIGN RIDER
// =======================
app.post("/orders/assign", (req, res) => {

  const { order_id, rider_id } = req.body;

  db.query(
    "UPDATE orders SET rider_id=?, delivery_status='Assigned' WHERE id=?",
    [rider_id, order_id],
    (err) => {
      if (err) return res.json({ success: false });
      res.json({ success: true });
    }
  );
});


// =======================
// UPDATE STATUS
// =======================
app.post("/orders/update-status", (req, res) => {

  const { order_id, status } = req.body;

  db.query(
    "UPDATE orders SET delivery_status=? WHERE id=?",
    [status, order_id],
    (err) => {
      if (err) return res.json({ success: false });
      res.json({ success: true });
    }
  );
});


// =======================
// RIDER ORDERS (FIXED)
// =======================
app.get("/rider/orders/:id", (req, res) => {

  const riderId = req.params.id;

  const sql = `
    SELECT 
      id,
      rider_id,
      name,
      price,
      address,
      delivery_status AS status
    FROM orders
    WHERE rider_id = ?
  `;

  db.query(sql, [riderId], (err, result) => {

    if (err) {
      console.log("SQL ERROR:", err);
      return res.status(500).json({
        success: false,
        message: err.message
      });
    }

    res.json(result);
  });
});


app.listen(3000, () => {
  console.log("Server running on port 3000");
});