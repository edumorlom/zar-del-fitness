import { imageSize } from "./image-size";

type ShotAlt = "fotoAlumno" | "fotoAlumna" | "fotoDosAlumnos";
const shot = (n: string, alt: ShotAlt = "fotoAlumno") => ({ src: `/img/t${n}.webp`, alt });

const gallery = [
  [
    shot("13"),
    shot("35"),
    shot("10", "fotoAlumna"),
    shot("02"),
    shot("14"),
    shot("15"),
    shot("16", "fotoAlumna"),
    shot("17"),
    shot("18"),
    shot("19"),
    shot("20"),
    shot("21"),
    shot("22"),
    shot("23"),
    shot("24"),
  ],
  [
    shot("05", "fotoAlumna"),
    shot("12"),
    shot("01", "fotoAlumna"),
    shot("06"),
    shot("25"),
    shot("26"),
    shot("27"),
    shot("28"),
    shot("29"),
    shot("30"),
    shot("31"),
    shot("32"),
    shot("33"),
    shot("34"),
  ],
];

export function galleryRows(labels: Record<ShotAlt, string>) {
  return gallery.map((row) => row.map(({ src, alt }) => ({ src, ...imageSize(src), alt: labels[alt] })));
}
