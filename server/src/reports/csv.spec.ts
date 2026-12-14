import { buildCsv } from "./csv";

describe("buildCsv", () => {
  it("формирует заголовок и строки с чч:мм:сс", () => {
    const csv = buildCsv([{ taskId: "1", title: "Тест", seconds: 3725 }]).split("\n");
    expect(csv[0]).toBe("Задача;Секунди;Час");
    expect(csv[1]).toBe('"Тест";3725;01:02:05');
  });

  it("экранирует кавычки в названии", () => {
    const csv = buildCsv([{ taskId: "1", title: 'Задача "A"', seconds: 90 }]);
    expect(csv).toContain('"Задача ""A""";90;00:01:30');
  });
});
