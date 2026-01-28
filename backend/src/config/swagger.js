const swaggerJSDoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "DroneOps Hub API",
      version: "1.0.0",
      description:
        "API documentation for DroneOps Hub — mission planning, fleet management, monitoring, and reporting."
    },
    servers: [
      { url: "https://droneops-hub.onrender.com/", description: "Local" }
    ]
  },
  apis: ["./src/routes/*.js"] // where swagger-jsdoc will read comments
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = { swaggerUi, swaggerSpec };
