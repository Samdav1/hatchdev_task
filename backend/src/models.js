import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

export const Employee = sequelize.define(
  "Employee",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(80),
      allowNull: false,
      validate: { notEmpty: true },
    },
  },
  { tableName: "employees" }
);

export const AttendanceRecord = sequelize.define(
  "AttendanceRecord",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("present", "late", "absent"),
      allowNull: false,
    },
  },
  {
    tableName: "attendance_records",
    indexes: [{ unique: true, fields: ["employeeId", "date"] }],
  }
);

Employee.hasMany(AttendanceRecord, {
  foreignKey: { name: "employeeId", allowNull: false },
  onDelete: "CASCADE",
});
AttendanceRecord.belongsTo(Employee, {
  foreignKey: { name: "employeeId", allowNull: false },
});

export const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(80),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(160),
      allowNull: false,
      unique: true,
    },
    passwordHash: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  { tableName: "users" }
);

export const Session = sequelize.define(
  "Session",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    token: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  { tableName: "sessions" }
);

User.hasMany(Session, {
  foreignKey: { name: "userId", allowNull: false },
  onDelete: "CASCADE",
});
Session.belongsTo(User, {
  foreignKey: { name: "userId", allowNull: false },
});
