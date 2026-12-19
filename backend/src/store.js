import { Op } from "sequelize";
import { sequelize } from "./db.js";
import { AttendanceRecord, Employee } from "./models.js";

const serializeEmployee = (employee) => ({
  id: employee.id,
  name: employee.name,
  createdAt: employee.createdAt,
});

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export const store = {
  async listEmployees() {
    const employees = await Employee.findAll({ order: [["createdAt", "ASC"]] });
    return employees.map(serializeEmployee);
  },

  async addEmployee(name) {
    const employee = await Employee.create({ name });
    return serializeEmployee(employee);
  },

  async removeEmployee(id) {
    if (!isUuid(id)) return false;
    return sequelize.transaction(async (transaction) => {
      const employee = await Employee.findByPk(id, { transaction });
      if (!employee) return false;
      await AttendanceRecord.destroy({ where: { employeeId: id }, transaction });
      await employee.destroy({ transaction });
      return true;
    });
  },

  async getDay(date) {
    const employees = await Employee.findAll({
      order: [["createdAt", "ASC"]],
      include: {
        model: AttendanceRecord,
        required: false,
        where: { date },
        attributes: ["status"],
      },
    });
    return employees.map((employee) => ({
      ...serializeEmployee(employee),
      status: employee.AttendanceRecords?.[0]?.status ?? null,
    }));
  },

  async saveDay(date, entries) {
    const employeeIds = entries.map((entry) => entry.employeeId).filter(isUuid);
    const known = await Employee.findAll({
      where: { id: { [Op.in]: employeeIds } },
      attributes: ["id"],
    });
    const knownIds = new Set(known.map((employee) => employee.id));

    await sequelize.transaction(async (transaction) => {
      for (const entry of entries) {
        if (!knownIds.has(entry.employeeId)) continue;
        const where = { employeeId: entry.employeeId, date };

        if (entry.status === null) {
          await AttendanceRecord.destroy({ where, transaction });
          continue;
        }

        const existing = await AttendanceRecord.findOne({ where, transaction });
        if (existing) {
          await existing.update({ status: entry.status }, { transaction });
        } else {
          await AttendanceRecord.create(
            { employeeId: entry.employeeId, date, status: entry.status },
            { transaction }
          );
        }
      }
    });

    return this.getDay(date);
  },
};
