var express = require("express");
var cors = require("cors");
var path = require("path");
require("dotenv").config({ path: "./config.env" });

//mongoDB coneection
const { MongoClient,ObjectId} = require("mongodb");

const uri = process.env.MONGODB_PREFIX + process.env.MONGODB_USERNAME + ":" + process.env.MONGODB_PASSWORD + process.env.MONGODB_URL;
const client = new MongoClient(uri);
const db = client.db("schooly");

var app = express();

app.use(cors());
app.use(express.json());

app.use(function(request, response, next) {
    const time = new Date().toLocaleString();
    console.log("[" + time + "] " + request.method + " request to:" + request.url);
    next();
});

var imagePath = path.resolve(__dirname, "images");
app.use("/images", express.static(imagePath));

app.use("/images", function(request, response) {
    response.status(404).send("Error: image not found - " + request.originalUrl);
});

// GET routes .... returns lessons from database
app.get("/lessons", async function(request, response) {
    let collection = await db.collection("lessons");
    let results = await collection.find({}).toArray();
    response.send(results);
});

// POST route: saves a new order to the database
app.post("/orders", async function(request, response) {
    var body = request.body;

    console.log("Order received");
    console.log("Name: " + body.name);
    console.log("Phone No: " + body.phone);
    console.log("Lesson IDs: " + body.lessonIDs);
    console.log("Spaces booked: " + body.spaces);

    let collection = await db.collection("orders");
    let result = await collection.insertOne(body);
    response.send(result);
});

// PUT - updates lesson fields
app.put("/lessons/:_id", async function(request, response) {
    var body = request.body;
    console.log("Update lesson " + request.params._id + " with: " + JSON.stringify(body));

    let collection = await db.collection("lessons");
    const query = { _id: new ObjectId(request.params._id) };
    const updates = {
        $set: body
    };
    let result = await collection.updateOne(query, updates);
    response.send(result);
});

// GET -searches lessons by subject, location, price or spaces
app.get("/search", async function(request, response) {
    const text = (request.query.q || "").toLowerCase().trim();

    let collection = await db.collection("lessons");
    let lessons = await collection.find({}).toArray();

    if (text === "") {
        response.send(lessons);
        return;
    }

    let results = lessons.filter(function(lesson) {
        return lesson.Subject.toLowerCase().includes(text) ||
               lesson.Location.toLowerCase().includes(text) ||
               String(lesson.Price).includes(text) ||
               String(lesson.availableSpaces).includes(text);
    });

    response.send(results);
});

// GET - returns all the teachers
app.get("/teachers", async function(request, response) {
    let collection = await db.collection("teachers");
    let results = await collection.find({}).toArray();
    response.send(results);
});

// GET returns all the lessons taught by one teacher
app.get("/teachers/:id/lessons", async function(request, response) {
    const teacherID = parseInt(request.params.id, 10);

    let teachers = await db.collection("teachers");
    let teacher = await teachers.findOne({ ID: teacherID });

    if (!teacher) {
        response.status(404).send("Teacher not found!");
        return;
    }

    let lessons = await db.collection("lessons");
    let results = await lessons.find({ ID: { $in: teacher.IDLessons } }).toArray();
    response.send(results);
});

// GET - returns spaces that have been purchased for lesson
app.get("/enrolment/:lessonid", async function(request, response) {
    const lessonID = parseInt(request.params.lessonid, 10);

    if (isNaN(lessonID)) {
        response.status(400).send("Lesson id must be a number!");
        return;
    }

    let lessons = await db.collection("lessons");
    let lesson = await lessons.findOne({ ID: lessonID });

    if (!lesson) {
        response.status(404).send("Lesson not found!");
        return;
    }

    let orders = await db.collection("orders");
    let allOrders = await orders.find({}).toArray();

    let enrolment = 0;
    for (const order of allOrders) {
        const ids = order.lessonIDs || [];
        for (const id of ids) {
            if (id === lessonID) {
                enrolment++;
            }
        }
    }

    response.json({ lessonID: lessonID, subject: lesson.Subject, enrolment: enrolment });
});

// DELETE route - removes  order that was used as Text - Miss Tessa Example
app.delete("/orders/:id", async function(request, response) {
    const query = { _id: new ObjectId(request.params.id) };
    let collection = await db.collection("orders");
    let result = await collection.deleteOne(query);
    response.send(result);
});

// 404 middleware
app.use(function(request, response) {
    response.status(404).send("Page not found!");
});

const port = process.env.PORT || 3000;
app.listen(port, function() {
    console.log("App started on port " + port);
});

