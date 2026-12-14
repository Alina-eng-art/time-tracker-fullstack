import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/app.setup";

// Тесты идут против настоящего PostgreSQL (TEST_DATABASE_URL), схема пересоздаётся при старте.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://tracker:tracker@localhost:5432/timetracker_test";
process.env.JWT_SECRET = "test-secret";
process.env.DB_DROP_SCHEMA = "true";

describe("Time Tracker API (e2e)", () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;

  const register = async (email: string) => {
    const res = await http
      .post("/api/auth/register")
      .send({ email, password: "password123" })
      .expect(201);
    return res.body.accessToken as string;
  };
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const createTask = async (token: string, title: string) =>
    (await http.post("/api/tasks").set(auth(token)).send({ title }).expect(201)).body;
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app.close();
  });

  describe("auth", () => {
    it("регистрирует, не даёт зарегистрировать дубликат и пускает по паролю", async () => {
      await register("a@test.com");
      await http
        .post("/api/auth/register")
        .send({ email: "A@test.com", password: "password123" }) // регистр не важен
        .expect(409);
      await http
        .post("/api/auth/login")
        .send({ email: "a@test.com", password: "password123" })
        .expect(200);
      await http
        .post("/api/auth/login")
        .send({ email: "a@test.com", password: "wrong-password" })
        .expect(401);
    });

    it("валидирует вход через Zod", async () => {
      const res = await http
        .post("/api/auth/register")
        .send({ email: "not-an-email", password: "123" })
        .expect(400);
      expect(res.body.errors.email).toBeDefined();
      expect(res.body.errors.password).toBeDefined();
    });

    it("закрывает защищённые маршруты без токена", async () => {
      await http.get("/api/tasks").expect(401);
      await http.get("/api/tasks").set({ Authorization: "Bearer garbage" }).expect(401);
    });
  });

  describe("tasks", () => {
    it("создаёт, переименовывает и удаляет задачу", async () => {
      const token = await register("tasks@test.com");
      const task = await createTask(token, "  Верстка  ");
      expect(task.title).toBe("Верстка"); // trim

      const renamed = await http
        .patch(`/api/tasks/${task.id}`)
        .set(auth(token))
        .send({ title: "Нова назва" })
        .expect(200);
      expect(renamed.body.title).toBe("Нова назва");

      await http.post("/api/tasks").set(auth(token)).send({ title: "   " }).expect(400);
      await http.patch(`/api/tasks/${task.id}`).set(auth(token)).send({}).expect(400);

      await http.delete(`/api/tasks/${task.id}`).set(auth(token)).expect(204);
      const list = await http.get("/api/tasks").set(auth(token)).expect(200);
      expect(list.body).toHaveLength(0);
    });

    it("не показывает и не даёт менять чужие задачи", async () => {
      const owner = await register("owner@test.com");
      const stranger = await register("stranger@test.com");
      const task = await createTask(owner, "Приватна");

      const list = await http.get("/api/tasks").set(auth(stranger)).expect(200);
      expect(list.body).toHaveLength(0);
      await http.patch(`/api/tasks/${task.id}`).set(auth(stranger)).send({ done: true }).expect(404);
      await http.delete(`/api/tasks/${task.id}`).set(auth(stranger)).expect(404);
      await http.post(`/api/tasks/${task.id}/start`).set(auth(stranger)).expect(404);
    });

    it("отклоняет некорректный id", async () => {
      const token = await register("uuid@test.com");
      await http.delete("/api/tasks/not-a-uuid").set(auth(token)).expect(400);
    });
  });

  describe("timer", () => {
    it("одновременно работает только один таймер", async () => {
      const token = await register("timer@test.com");
      const a = await createTask(token, "A");
      const b = await createTask(token, "B");

      await http.post(`/api/tasks/${a.id}/start`).set(auth(token)).expect(200);
      await http.post(`/api/tasks/${b.id}/start`).set(auth(token)).expect(200);

      const { body: entries } = await http.get("/api/entries").set(auth(token)).expect(200);
      expect(entries).toHaveLength(2);
      const running = entries.filter((e: { end: number | null }) => e.end === null);
      expect(running).toHaveLength(1);
      expect(running[0].taskId).toBe(b.id);

      await http.post("/api/timer/stop").set(auth(token)).expect(204);
      const after = await http.get("/api/entries").set(auth(token)).expect(200);
      expect(after.body.every((e: { end: number | null }) => e.end !== null)).toBe(true);
    });

    it("не запускает таймер для выполненной задачи, а выполнение останавливает таймер", async () => {
      const token = await register("done@test.com");
      const task = await createTask(token, "Задача");
      await http.post(`/api/tasks/${task.id}/start`).set(auth(token)).expect(200);

      await http.patch(`/api/tasks/${task.id}`).set(auth(token)).send({ done: true }).expect(200);
      const { body: entries } = await http.get("/api/entries").set(auth(token)).expect(200);
      expect(entries[0].end).not.toBeNull();

      await http.post(`/api/tasks/${task.id}/start`).set(auth(token)).expect(400);
    });

    it("удаление задачи удаляет её записи времени", async () => {
      const token = await register("cascade@test.com");
      const task = await createTask(token, "Задача");
      await http.post(`/api/tasks/${task.id}/start`).set(auth(token)).expect(200);
      await http.delete(`/api/tasks/${task.id}`).set(auth(token)).expect(204);
      const { body } = await http.get("/api/entries").set(auth(token)).expect(200);
      expect(body).toHaveLength(0);
    });
  });

  describe("reports", () => {
    it("считает секунды по задачам (SQL JOIN + GROUP BY) и отдаёт CSV", async () => {
      const token = await register("report@test.com");
      const a = await createTask(token, "Робоча");
      await createTask(token, "Порожня"); // без записей времени — должна попасть в отчёт с нулём

      await http.post(`/api/tasks/${a.id}/start`).set(auth(token)).expect(200);
      await sleep(1200);
      await http.post("/api/timer/stop").set(auth(token)).expect(204);

      const { body } = await http.get("/api/reports/summary").set(auth(token)).expect(200);
      expect(body.rows).toHaveLength(2);
      const worked = body.rows.find((r: { title: string }) => r.title === "Робоча");
      const empty = body.rows.find((r: { title: string }) => r.title === "Порожня");
      expect(worked.seconds).toBeGreaterThanOrEqual(1);
      expect(empty.seconds).toBe(0);
      expect(body.totalSeconds).toBe(worked.seconds);

      const csv = await http.get("/api/reports/export").set(auth(token)).expect(200);
      expect(csv.headers["content-type"]).toContain("text/csv");
      expect(csv.text.split("\n")[0]).toBe("Задача;Секунди;Час");
      expect(csv.text).toContain('"Робоча"');
    });

    it("в отчёт попадают только задачи самого пользователя", async () => {
      const u1 = await register("r1@test.com");
      const u2 = await register("r2@test.com");
      await createTask(u1, "Чужа");
      const { body } = await http.get("/api/reports/summary").set(auth(u2)).expect(200);
      expect(body.rows).toHaveLength(0);
    });
  });
});
