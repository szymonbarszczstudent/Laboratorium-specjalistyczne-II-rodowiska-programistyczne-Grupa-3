import { CreationOptional, DataTypes, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import { sequelize } from "./db";

// Jedna ocena (+1 / -1) jednej osoby dla jednego wpisu
export class PostVote extends Model<InferAttributes<PostVote>, InferCreationAttributes<PostVote>> {
  declare id: CreationOptional<number>;
  declare postId: number;
  declare userId: number;
  declare value: number;
}

PostVote.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  postId: { type: DataTypes.INTEGER, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  value: { type: DataTypes.INTEGER, allowNull: false },
}, {
  sequelize,
  tableName: "post_votes",
  timestamps: false,
  indexes: [{ unique: true, fields: ["postId", "userId"] }],
});
