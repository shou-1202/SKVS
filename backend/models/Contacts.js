import mongoose from "mongoose";

const ContactsSchema = new mongoose.Schema({
  name: String,
  contact: String,
});

export const Contacts = mongoose.model('Contacts', ContactsSchema);