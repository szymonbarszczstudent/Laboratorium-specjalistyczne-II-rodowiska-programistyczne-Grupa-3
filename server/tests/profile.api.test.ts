import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { DataTypes } from "sequelize";
import { app } from "../src/app";
import { config } from "../src/config";
import { sequelize } from "../src/db";
import { addMissingUserColumns } from "../src/migrate";

let server: Server;
let base: string;

async function call(method: string, path: string, token?: string, body?: unknown) {
  const response = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  return { status: response.status, body: text.startsWith("{") || text.startsWith("[") ? JSON.parse(text) : null };
}

async function createAccount(email: string) {
  await call("POST", "/api/auth/register", undefined, { email, password: "Haslo1234!" });
  const login = await call("POST", "/api/auth/login", undefined, { email, password: "Haslo1234!" });
  return login.body.token as string;
}

beforeAll(async () => {
  config.jwtSecret = "x".repeat(64);
  await sequelize.sync({ force: true }); // wyłącznie testowa baza :memory:
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  server.close();
  await sequelize.close();
});

test("profil: zmiana nazwy i avatara, odrzucenie złych danych", async () => {
  const token = await createAccount("profil@example.com");
  const avatar = "data:image/png;base64,iVBORw0KGgo=";

  const updated = await call("PATCH", "/api/users/me", token, { displayName: " Ala ", avatar });
  expect(updated.status).toBe(200);
  expect(updated.body).toMatchObject({ displayName: "Ala", avatar });
  expect(updated.body).not.toHaveProperty("passwordHash");

  expect((await call("PATCH", "/api/users/me", token, { avatar: "javascript:alert(1)" })).status).toBe(400);
  expect((await call("PATCH", "/api/users/me", undefined, { displayName: "Ktoś" })).status).toBe(401);
});

test("hasło: wymaga obecnego hasła", async () => {
  const token = await createAccount("haslo@example.com");
  const change = (currentPassword: string) =>
    call("PUT", "/api/users/me/password", token, { currentPassword, newPassword: "NoweHaslo1234!" });

  expect((await change("zle-haslo")).status).toBe(400);
  expect((await change("Haslo1234!")).status).toBe(200);
  const login = await call("POST", "/api/auth/login", undefined, { email: "haslo@example.com", password: "NoweHaslo1234!" });
  expect(login.status).toBe(200);
});

test("cytaty: dodawanie, lista publiczna bez e-maila, usuwanie tylko własnych", async () => {
  const owner = await createAccount("autor@example.com");
  const other = await createAccount("inny@example.com");

  expect((await call("POST", "/api/quotes", undefined, { content: "x" })).status).toBe(401);
  expect((await call("POST", "/api/quotes", owner, { content: "   " })).status).toBe(400);
  expect((await call("POST", "/api/quotes", owner, { content: "a".repeat(301) })).status).toBe(400);
  const created = await call("POST", "/api/quotes", owner, { content: "Mniej znaczy więcej" });
  expect(created.status).toBe(201);

  const publicList = await call("GET", "/api/quotes");
  expect(publicList.body).toHaveLength(1);
  expect(JSON.stringify(publicList.body)).not.toContain("autor");
  expect((await call("GET", "/api/quotes/mine", owner)).body).toHaveLength(1);
  expect((await call("GET", "/api/quotes/mine", other)).body).toHaveLength(0);

  expect((await call("DELETE", `/api/quotes/${created.body.id}`, other)).status).toBe(404);
  expect((await call("DELETE", `/api/quotes/${created.body.id}`, owner)).status).toBe(204);
});

test("migracja: dodaje brakujące kolumny bez utraty kont", async () => {
  const queryInterface = sequelize.getQueryInterface();
  await sequelize.sync({ force: true });
  await queryInterface.dropTable("users");
  await queryInterface.createTable("users", {
    id: { type: DataTypes.INTEGER, primaryKey: true },
    email: { type: DataTypes.STRING },
  });
  await sequelize.query("INSERT INTO users (id, email) VALUES (1, 'stare@example.com')");

  await addMissingUserColumns();
  await addMissingUserColumns(); // drugie wywołanie nic nie psuje

  const [rows] = await sequelize.query("SELECT email, displayName, avatar FROM users");
  expect(rows).toEqual([{ email: "stare@example.com", displayName: null, avatar: null }]);
});
