require("dotenv").config();

const express = require("express");
const bodyParser = require("body-parser");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");

const User = require("./models/User");
const Item = require("./models/Item");

const app = express();
const PORT = process.env.PORT || 5000;

// ---------- MIDDLEWARE ----------
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.set("view engine", "ejs");

// ---------- DATABASE ----------
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error(err));

// ---------- JWT FUNCTIONS ----------
function generateToken(user) {
  return jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function verifyToken(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: "No token" });

  const token = auth.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

// ---------- ROUTES ----------

// Registration & Login Pages
app.get("/", (req, res) => res.render("index")); // Registration page
app.get("/login", (req, res) => res.render("login")); // Login page

// Home / Selection Page
app.get("/home", (req, res) => res.render("select")); // select.ejs

// Results Page (empty initially)
app.get("/results", (req, res) =>
  res.render("results", { items: [], totals: {} })
);

// ---------- AUTH ----------

// Register
app.post("/auth/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.send("All fields required");

  const exists = await User.findOne({ email });
  if (exists) return res.send("Email already exists");

  const hash = await bcrypt.hash(password, 10);
  await new User({ name, email, passwordHash: hash }).save();

  res.redirect("/login");
});

// Login
app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if (!user) return res.send("Invalid credentials");

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) return res.send("Invalid credentials");

  const token = generateToken(user);
  res.set("Authorization", `Bearer ${token}`);
  res.redirect("/home");
});

// ---------- COURSE API (optional) ----------
app.post("/api/items", verifyToken, async (req, res) => {
  const { name, qty } = req.body;
  const item = new Item({ user: req.userId, name, qty });
  await item.save();
  res.json(item);
});

app.get("/api/items", verifyToken, async (req, res) => {
  const items = await Item.find({ user: req.userId });
  res.json(items);
});

app.delete("/api/items/:id", verifyToken, async (req, res) => {
  await Item.findByIdAndDelete(req.params.id);
  res.json({ message: "Course removed" });
});

// ---------- COURSE FEE LOGIC ----------
function generateFee() {
  return Math.floor(Math.random() * (6000 - 2000 + 1)) + 2000;
}

// ---------- SUBMISSION OF SELECTED COURSES & BOOKS ----------
app.post("/submit-choices", (req, res) => {
  const selectedCourses = req.body.courses || [];
  const selectedSubjects = req.body.subjects || [];

  let items = [];

  // Generate fees for courses
  selectedCourses.forEach(course => {
    items.push({
      name: course,
      udemy: generateFee(),
      coursera: generateFee(),
      unacademy: generateFee(),
      skillshare: generateFee()
    });
  });

  // Generate fees for subjects/books
  selectedSubjects.forEach(subject => {
    items.push({
      name: subject,
      udemy: generateFee(),
      coursera: generateFee(),
      unacademy: generateFee(),
      skillshare: generateFee()
    });
  });

  // Calculate totals
  const totals = {
    udemy: items.reduce((acc, i) => acc + i.udemy, 0),
    coursera: items.reduce((acc, i) => acc + i.coursera, 0),
    unacademy: items.reduce((acc, i) => acc + i.unacademy, 0),
    skillshare: items.reduce((acc, i) => acc + i.skillshare, 0),
  };

  res.render("results", { items, totals });
});
// ---------- GO BACK TO DASHBOARD ----------
app.get("/back-to-dashboard", (req, res) => {
  res.redirect("/home"); // redirect to the selection/dashboard page
});
// ---------- SERVER ----------
app.listen(PORT, () =>
  console.log(`Server running at http://localhost:${PORT}`)
);
