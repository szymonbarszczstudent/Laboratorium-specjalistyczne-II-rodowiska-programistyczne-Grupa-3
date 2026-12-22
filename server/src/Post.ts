import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { sequelize } from "./db";

export class Post extends Model<
  InferAttributes<Post>,
  InferCreationAttributes<Post>
> {
  declare id: CreationOptional<number>;
  declare title: string;
  declare excerpt: string;
  declare content: CreationOptional<string>;
  declare imageUrl: string;
  declare author: string;
  declare category: CreationOptional<string>;
  declare tags: CreationOptional<string>;
  declare userId: CreationOptional<number | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Post.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(160), allowNull: false },
  excerpt: { type: DataTypes.STRING(500), allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
  imageUrl: { type: DataTypes.TEXT, allowNull: false },
  author: { type: DataTypes.STRING(254), allowNull: false },
  category: { type: DataTypes.STRING(40), allowNull: false, defaultValue: "Inne" },
  tags: { type: DataTypes.TEXT, allowNull: false, defaultValue: "[]" },
  userId: { type: DataTypes.INTEGER, allowNull: true },
  createdAt: DataTypes.DATE,
  updatedAt: DataTypes.DATE,
}, {
  sequelize,
  tableName: "posts",
  timestamps: true,
});
