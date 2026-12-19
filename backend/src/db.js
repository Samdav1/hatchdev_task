import { Sequelize } from "sequelize";

const dialect = (process.env.DB_DIALECT || "postgres").toLowerCase();

function isTrue(value) {
  return ["1", "true", "yes", "on"].includes(String(value || "").toLowerCase());
}

const common = { logging: false };

export const sequelize =
  dialect === "sqlite"
    ? new Sequelize({
        ...common,
        dialect: "sqlite",
        storage: process.env.DB_STORAGE || "./data/attendance.sqlite",
      })
    : new Sequelize(
        process.env.DB_NAME || "attendance",
        process.env.DB_USER || "attendance",
        process.env.DB_PASSWORD || "attendance",
        {
          ...common,
          dialect,
          host: process.env.DB_HOST || "localhost",
          port: Number(process.env.DB_PORT || (dialect === "mysql" ? 3306 : 5432)),
          dialectOptions: isTrue(process.env.DB_SSL)
            ? { ssl: { require: true, rejectUnauthorized: false } }
            : undefined,
        }
      );
