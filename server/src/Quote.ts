import {
  CreationOptional, DataTypes, InferAttributes, InferCreationAttributes,
  Model, NonAttribute,
} from "sequelize";
import { sequelize } from "./db";
import { User } from "./User";

export class Quote extends Model<
  InferAttributes<Quote, { omit: "author" }>,
  InferCreationAttributes<Quote, { omit: "author" }>
> {
  declare id: CreationOptional<number>;
  declare userId: number;
  declare content: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare author?: NonAttribute<User>;
}

Quote.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  content: { type: DataTypes.STRING(300), allowNull: false },
  createdAt: DataTypes.DATE,
  updatedAt: DataTypes.DATE,
}, {
  sequelize,
  tableName: "quotes",
  timestamps: true,
});

Quote.belongsTo(User, { as: "author", foreignKey: "userId", onDelete: "CASCADE" });
