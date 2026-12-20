import Image from "next/image";
import type { BoardSet } from "@/lib/creativeCaseStudies/boardSets";
import "./BoardFolderArt.css";

type Print = { width: number; height: number; edge?: string; paper?: string };
type FolderCards = Record<"left" | "middle" | "right", Print & { file: string }>;

// Transparent inserts already carry their contours. Only opaque prints need a clip path.
const loopppCards: FolderCards = {
  left: { file: "logo-card.svg", width: 340, height: 248 },
  middle: { file: "youpi.webp", width: 860, height: 474 },
  right: {
    file: "vessel.webp", width: 460, height: 623,
    paper: `M100 136
      C94 118 101 116 119 118 C163 122 190 116 190 93
      C190 65 184 30 203 15 C225 -2 246 20 265 19
      C278 19 281 1 293 1 C315 1 306 57 317 88
      C351 187 387 267 369 380 C366 397 380 395 384 411
      C388 427 401 419 431 460 C440 472 425 480 434 489
      C478 529 462 569 394 599 C337 625 244 631 149 612
      C117 605 75 628 59 586 C55 574 37 577 16 553
      C-10 523 -4 494 29 476 C67 453 117 452 108 418
      C99 384 119 382 143 370 C167 358 157 307 100 136 Z`,
  },
};

function BoardImage({ art, id, src }: { art: Print; id: string; src: string }) {
  const { width, height, edge, paper } = art;
  return (
    <>
      {paper && (
        <svg className="board-paper" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
          <path d={paper} fill="white" stroke="white" strokeWidth="18" strokeLinejoin="round" />
        </svg>
      )}
      {edge && (
        <svg width="0" height="0" className="absolute">
          <defs>
            <clipPath id={id} clipPathUnits="objectBoundingBox">
              <path d={edge} transform={`scale(${1 / width} ${1 / height})`} clipRule="evenodd" />
            </clipPath>
          </defs>
        </svg>
      )}
      <Image src={src} alt="" width={width} height={height} unoptimized draggable={false}
        style={edge ? { clipPath: `url(#${id})` } : undefined} />
    </>
  );
}

export function BoardCards({ series }: { series: BoardSet }) {
  if (series === "appliance-monsters") {
    return (
      <span className="appliance-reel" aria-hidden="true">
        <span className="appliance-film">
          <span className="appliance-film__strip">
            {["left", "middle", "right"].map((shot, index) => (
              <span className="appliance-film__frame" key={shot}>
                <span className={`appliance-film__image appliance-film__image--${shot}`} />
                <i>0{index + 1} ▸</i>
              </span>
            ))}
          </span>
        </span>
      </span>
    );
  }

  return (
    <span aria-hidden="true">
      {Object.entries(loopppCards).map(([position, art]) => (
        <span className={`board-card board-card--${position}`} key={position}>
          <BoardImage art={art} id={`print-${series}-${position}`}
            src={`/folders/${series}/${art.file}`} />
        </span>
      ))}
    </span>
  );
}

// Contours in thumbnail coordinates. The original boards remain intact.
const loopppSticker: Print = {
  width: 680, height: 482,
  // A continuous paper outline bridges the openings between the legs and claws.
  paper: `M137 221 C133 170 136 132 161 104 C172 92 208 103 222 120
    C239 141 265 135 274 120 C292 90 303 30 369 17
    C409 9 476 11 500 25 C558 55 547 102 573 102
    C628 90 627 143 616 216 C608 271 619 268 645 291
    C664 308 688 334 652 339 C613 344 622 355 615 389
    C610 412 517 466 466 467 C412 468 391 438 361 435
    C332 432 373 391 350 374 C335 363 304 362 281 368
    C232 381 239 430 211 435
    C191 439 170 462 135 462 C93 462 10 407 9 383
    C8 362 46 353 34 330 C19 302 55 281 110 269
    C132 265 139 250 137 221 Z`,
  edge: `M138 221 C134 169 138 132 162 105 C173 93 207 104 220 119
    Q233 132 234 156 Q240 131 248 134 Q265 136 277 138
    C283 93 311 30 368 18 C417 10 473 13 501 27 Q548 48 564 105
    C612 88 633 119 616 211 Q609 253 617 272
    C650 286 693 333 655 337 Q622 341 613 348
    C617 365 622 392 605 404 C577 431 505 464 466 467
    C415 469 386 438 360 435 C348 434 356 414 373 414
    C403 410 455 417 472 413 Q507 403 558 378
    Q537 387 522 393 Q510 397 504 385 Q477 401 418 397
    C408 396 420 391 428 390 C442 388 443 369 464 369
    L499 360 C481 353 474 352 465 332 Q436 361 405 364
    Q340 365 300 364 L279 354 Q269 377 249 370 Q244 364 259 351
    C218 368 256 397 213 389 Q199 386 221 367 C229 357 212 326 252 331
    L245 321 Q237 319 234 295 Q203 289 189 260 Q187 224 190 177
    Q144 229 168 276 Q191 310 145 311 Q104 310 78 321
    L78 331 C107 330 116 358 158 368 C171 369 174 387 189 388
    Q197 397 145 392 C124 390 99 352 93 368 Q85 380 149 410
    C171 414 213 402 220 427 Q222 433 205 433
    C200 451 160 459 137 462 C101 465 19 413 9 382
    Q15 364 40 359 Q45 346 59 338 C-4 322 56 280 107 270
    Q141 267 138 221 Z
    M235 168 Q233 217 260 232 L277 210 Q265 206 269 185 Q273 153 261 149 Z
    M570 178 Q576 232 558 275 C596 244 599 233 570 178 Z
    M519 301 Q539 334 531 339 L543 345 Q575 331 600 340 L617 321
    Q601 315 592 316 Q602 335 553 310 Q546 296 519 301 Z`,
};

export function BoardSticker({ series }: { series: BoardSet }) {
  if (series === "appliance-monsters") {
    return (
      <span className="appliance-print" aria-hidden="true">
        <span className="appliance-print__paper">
          <span className="appliance-print__image" />
        </span>
      </span>
    );
  }

  return (
    <span className="board-sticker" aria-hidden="true">
      <BoardImage art={loopppSticker} id={`sticker-${series}`} src={`/folders/${series}/front.webp`} />
    </span>
  );
}
