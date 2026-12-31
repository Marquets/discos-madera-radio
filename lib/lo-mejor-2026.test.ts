import { expect, test } from "vitest";
import { conFijos, TOPS } from "./lo-mejor-2026";

const [marco] = TOPS;
const otro = { name: "Otra", discos: [marco.discos[0]] };

test("los tops del código salen delante de los aprobados, aunque coincida algún disco", () => {
  expect(conFijos([otro])).toEqual([...TOPS, otro]);
});

test("la versión del formulario de un top del código no sale repetida, aunque cambie algún disco", () => {
  const enviado = { name: "Marcuchi", discos: [...marco.discos.slice(1), { title: "Otro", artist: "Otra", cover: "", url: "https://open.spotify.com/album/otro" }] };
  expect(conFijos([enviado])).toEqual(TOPS);
});
