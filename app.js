require('dotenv').config();
const express = require('express');
const path = require('path');
const app = express();
const port = 3004;
const fs = require('fs')
const cors = require('cors');
const cookieParser=require('cookie-parser')
const DatabaseConnection = require("./app/config/dbcon");

//DATABASE CONNECTION//
DatabaseConnection();


//Define JSON//
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors())

app.use(cors({
  origin: 'http://localhost:3000', 
  credentials: true,               
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(cookieParser());

//STATIC FILES //

app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "/uploads")));
app.use("/uploads", express.static("uploads"));



const userRoute = require('./app/routes/user')
app.use("/api", userRoute)


const taskRoute = require('./app/routes/task')
app.use("/app", taskRoute)


app.listen(port, () => {
  console.log("Server is running in this port", port);
});
