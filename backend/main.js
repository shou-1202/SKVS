import mongoose from "mongoose";
import express from "express";
import { Contacts } from "./models/Contacts.js";
import cors from "cors";


const app = express()
const port = 3000

app.use(express.json());
app.use(cors());
mongoose.connect("mongodb://localhost:27017/contacts")
.then(() => console.log("Mongodb connected"))
.catch(err => console.error("MongoDB Error:", err));

 


app.post("/contacts", async (req, res) => {
  try {
    const contact = new Contacts(req.body);
    await contact.save();
    res.status(201).json({ success: true, contact });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.get("/contacts", async (req, res) => {
  try {
    const contacts = await Contacts.find().sort({ createdAt: -1 });
    res.json({ success: true, contacts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
