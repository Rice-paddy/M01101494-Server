var express = require("express");
var cors = require("cors");
var path = require("path");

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

//routes ....

app.use(function(request, response) {
    response.status(404).send("Page not found!");
});

const port = process.env.PORT || 3000;
app.listen(port, function() {
    console.log("App started on port " + port);
});