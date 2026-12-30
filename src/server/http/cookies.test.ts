import { CookieJar } from "./cookies";

describe("CookieJar", () => {
  it("ist anfangs leer", () => {
    expect(new CookieJar().header()).toBe("");
  });

  it("übernimmt Name und Wert und ignoriert Attribute", () => {
    const jar = new CookieJar();
    jar.store(["wosid=abc; Path=/; HttpOnly", "woinst=11"]);
    expect(jar.header()).toBe("wosid=abc; woinst=11");
  });

  it("überschreibt Werte und löscht Cookies mit leerem Wert", () => {
    const jar = new CookieJar();
    jar.store(["a=1", "b=2"]);
    jar.store(["a=3", "b=; Max-Age=0"]);
    expect(jar.header()).toBe("a=3");
  });

  it("ignoriert kaputte Header und erhält '=' im Wert", () => {
    const jar = new CookieJar();
    jar.store(["", "ohneWert", "=nurWert", "token=x=y"]);
    expect(jar.header()).toBe("token=x=y");
  });
});
