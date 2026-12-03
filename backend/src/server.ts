import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { AppError } from "./middleware/error.middleware";
import healthRoutes from "./routes/health.routes";
import authRoutes from "./routes/auth.routes";
import patientRoutes from "./routes/patient.routes";
import doctorRoutes from "./routes/doctor.routes";
import appointmentRoutes from "./routes/appointment.routes";
import doctorAppointmentRoutes from "./routes/doctor-appointment.routes";
import consultationRoutes from "./routes/consultation.routes";
import medicalRecordRoutes from "./routes/medical-record.routes";
import prescriptionRoutes from "./routes/prescription.routes";
import documentRoutes from "./routes/document.routes";
import notificationRoutes from "./routes/notification.routes";
import adminUserRoutes from "./routes/admin-user.routes";
import adminDoctorRoutes from "./routes/admin-doctor.routes";
import adminPatientRoutes from "./routes/admin-patient.routes";
import adminAppointmentRoutes from "./routes/admin-appointment.routes";
import auditLogRoutes from "./routes/audit-log.routes";
import { checkDatabaseConnection } from "./lib/db";
import { prisma } from "./lib/prisma";
import { notFoundHandler } from "./middleware/not-found.middleware";
import { errorHandler } from "./middleware/error.middleware";
import { requireSameOrigin } from "./middleware/csrf.middleware";

const app = express();
const PORT = env.PORT;

app.set("trust proxy", env.TRUST_PROXY);
app.use(helmet());
app.use(requireSameOrigin);
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server requests, curl, and health checks without Origin header
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalized = origin.trim().replace(/\/+$/, "");
      if (env.CORS_ORIGINS.includes(normalized)) {
        callback(null, true);
        return;
      }
      const err: AppError = new Error("Not allowed by CORS");
      err.statusCode = 403;
      err.isOperational = true;
      callback(err);
    },
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json());

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/doctors/appointments", doctorAppointmentRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/consultations", consultationRoutes);
app.use("/api/medical-records", medicalRecordRoutes);
app.use("/api/prescriptions", prescriptionRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin/users", adminUserRoutes);
app.use("/api/admin/doctors", adminDoctorRoutes);
app.use("/api/admin/patients", adminPatientRoutes);
app.use("/api/admin/appointments", adminAppointmentRoutes);
app.use("/api/admin/audit-logs", auditLogRoutes);

// Centralized 404 handler for unknown API routes (must be registered after all routes but before errorHandler)
app.use(notFoundHandler);

// Centralized error handling middleware (must be registered after all routes)
app.use(errorHandler);

const startServer = async () => {
  const isDbConnected = await checkDatabaseConnection();
  if (isDbConnected) {
    console.log("Database connection established successfully.");
  } else {
    console.warn("Warning: Could not connect to database on startup.");
  }

  const server = app.listen(PORT, () => {
    console.log(`MediFlow API running on port ${PORT}`);
  });

  const gracefulShutdown = (signal: string) => {
    console.log(`Received ${signal}. Initiating graceful shutdown...`);

    server.close(async (err) => {
      if (err) {
        console.error("Error closing HTTP server:", err);
      } else {
        console.log("HTTP server closed.");
      }

      try {
        await prisma.$disconnect();
        console.log("Prisma client disconnected successfully.");
        process.exit(err ? 1 : 0);
      } catch (dbErr) {
        console.error("Error disconnecting Prisma client:", dbErr);
        process.exit(1);
      }
    });
  };

  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
};

export { app };

if (require.main === module) {
  startServer();
}
