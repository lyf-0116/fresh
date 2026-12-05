import { expect } from "@std/expect";
import { IslandPreparer } from "./build_cache.ts";
import type { ServerIslandRegistry } from "./context.ts";

Deno.test(
  "IslandPreparer - assigns unique names for same export names",
  () => {
    const preparer = new IslandPreparer();
    const registry: ServerIslandRegistry = new Map();

    const CounterA = () => null;
    const CounterB = () => null;

    preparer.prepare(registry, { Counter: CounterA }, "/a.js", "a", []);
    preparer.prepare(registry, { Counter: CounterB }, "/b.js", "b", []);

    expect(registry.get(CounterA)!.name).toEqual("Counter");
    expect(registry.get(CounterB)!.name).toEqual("Counter_1");
  },
);

Deno.test("IslandPreparer - keeps names stable when re-prepared", () => {
  const preparer = new IslandPreparer();
  const registry: ServerIslandRegistry = new Map();

  const CounterA = () => null;
  const CounterB = () => null;

  preparer.prepare(registry, { Counter: CounterA }, "/a.js", "a", []);
  preparer.prepare(registry, { Counter: CounterB }, "/b.js", "b", []);

  // Simulate a rebuild that re-prepares modules in a different order:
  // names must not drift.
  preparer.prepare(registry, { Counter: CounterB }, "/b_v2.js", "b", []);
  preparer.prepare(registry, { Counter: CounterA }, "/a_v2.js", "a", []);

  expect(registry.get(CounterA)!.name).toEqual("Counter");
  expect(registry.get(CounterB)!.name).toEqual("Counter_1");
  // The browser chunk path is refreshed on re-prepare.
  expect(registry.get(CounterA)!.file).toEqual("/a_v2.js");
  expect(registry.get(CounterB)!.file).toEqual("/b_v2.js");
});

Deno.test(
  "IslandPreparer - literal suffixed export name cannot collide",
  () => {
    const preparer = new IslandPreparer();
    const registry: ServerIslandRegistry = new Map();

    const first = () => null;
    const second = () => null;
    const third = () => null;

    preparer.prepare(registry, { Counter: first }, "/a.js", "a", []);
    preparer.prepare(registry, { Counter: second }, "/b.js", "b", []);
    preparer.prepare(registry, { Counter_1: third }, "/c.js", "c", []);

    const names = [first, second, third].map((fn) => registry.get(fn)!.name);
    expect(new Set(names).size).toBe(3);
  },
);
