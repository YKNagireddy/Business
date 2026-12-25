import React, { useEffect, useRef, useState } from "react";

const CARD_HEIGHT = 350;
const CARD_GAP = 16;
const TILT = 30; // laptop: how much the 1st and 5th cards are turned

const mod = (n, m) => ((n % m) + m) % m;

// Position from the centre: ..., -2, -1, 0, 1, 2, ...
const getOffset = (index, centre, count) => {
  let offset = mod(index - centre, count);
  if (offset > Math.floor(count / 2)) offset -= count;
  return offset;
};

// Laptop and desktop: 1 card left, 3 in the centre, 1 card right
const getLaptopPlace = (offset, cardWidth) => {
  const distance = Math.abs(offset);
  const side = Math.sign(offset);
  const outer = cardWidth * 2 + 2 * CARD_GAP;

  if (distance <= 1) {
    return { x: offset * (cardWidth + CARD_GAP), z: 0, rotate: 0, visible: true };
  }
  if (distance === 2) {
    return { x: side * outer, z: 0, rotate: side * TILT, visible: true };
  }
  // The other cards wait behind
  return { x: side * cardWidth, z: -500, rotate: side * TILT, visible: false };
};

export default function Carousel3D({
  items = [],
  getKey = (item) => item.name,
  getLabel = (item) => item.name,
  getImage = () => null,
  renderCard,
  onSelect = () => {},
}) {
  // "turn" keeps counting, so the ring never spins back the long way
  const [position, setPosition] = useState({ turn: 0, previous: 0 });
  const [stage, setStage] = useState(null);
  const [containerWidth, setContainerWidth] = useState(() =>
    typeof window === "undefined" ? 1200 : window.innerWidth
  );

  const startX = useRef(null);
  const dragMoved = useRef(false);

  const count = items.length;

  // RESPONSIVE SETTINGS
  const isLaptop = containerWidth >= 900;

  const cardWidth = isLaptop
    ? Math.min(230, (containerWidth - 4 * CARD_GAP) / 5.3)
    : Math.min(230, containerWidth - 40);

  // Mobile ring, same as the HTML file (380px for 10 cards of 230px)
  const radius =
    count > 1 ? cardWidth / 2 / Math.tan(Math.PI / count) + 26 : 0;

  const angle = count > 0 ? 360 / count : 0;

  // RESET WHEN PAGINATION CHANGES
  const signature = items.map(getKey).join("|");

  useEffect(() => {
    setPosition({ turn: 0, previous: 0 });
  }, [signature]);

  // MEASURE ACTUAL CAROUSEL WIDTH (also works when items load later)
  useEffect(() => {
    if (!stage) return undefined;

    const observer = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width);
    });

    observer.observe(stage);

    return () => observer.disconnect();
  }, [stage]);

  if (!count) return null;

  // On laptop start at the 3rd card, so cards 1 to 5 are shown first
  const start = isLaptop ? Math.min(2, count - 1) : 0;
  const selectedIndex = mod(start + position.turn, count);

  // NEXT AND PREVIOUS
  const move = (steps) =>
    setPosition({
      turn: position.turn + steps,
      previous: position.turn,
    });

  const goTo = (index) => move(getOffset(index, selectedIndex, count));

  const next = () => move(1);
  const previous = () => move(-1);

  // MOUSE AND TOUCH DRAG
  const handlePointerDown = (e) => {
    startX.current = e.clientX;
    dragMoved.current = false;
  };

  const handlePointerUp = (e) => {
    if (startX.current === null) return;

    const movement = e.clientX - startX.current;

    startX.current = null;

    if (Math.abs(movement) > 40) {
      dragMoved.current = true;

      move(movement < 0 ? 1 : -1);

      setTimeout(() => {
        dragMoved.current = false;
      }, 100);
    }
  };

  // CARD CLICK
  const handleCardClick = (index) => {
    if (dragMoved.current) return;

    if (index === selectedIndex) {
      onSelect(items[index]);
    } else {
      goTo(index);
    }
  };

  const buttonStyle = {
    minWidth: 46,
    minHeight: 44,
    padding: "0 16px",
    borderRadius: 30,
    border: "1px solid #c49a35",
    background: "#ffffff",
    color: "#14213d",
    fontSize: 18,
    fontWeight: 600,
    cursor: "pointer",
  };

  return (
    <div className="w-full">

      {/* 3D ROTATION AREA */}

      <div
        ref={setStage}
        className="relative w-full overflow-hidden select-none"
        style={{
          height: CARD_HEIGHT + 60,
          perspective: "1100px",
          touchAction: "pan-y",
        }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          startX.current = null;
        }}
      >

        {/* RING: on mobile the whole ring turns */}

        <div
          className="motion-reduce:!transition-none"
          style={{
            position: "absolute",
            top: 20,
            left: "50%",
            width: cardWidth,
            height: CARD_HEIGHT,
            marginLeft: -cardWidth / 2,
            transformStyle: "preserve-3d",
            transform: isLaptop
              ? "none"
              : `translateZ(-${radius}px) rotateY(${-(start + position.turn) * angle}deg)`,
            transition: isLaptop ? "none" : "transform .7s",
          }}
        >

          {items.map((item, index) => {
            const activeCard = index === selectedIndex;
            const offset = getOffset(index, selectedIndex, count);
            const before = getOffset(index, start + position.previous, count);
            const place = getLaptopPlace(offset, cardWidth);

            // Mobile: cards facing front. Laptop: the 5 cards on screen
            const visible = isLaptop
              ? place.visible
              : Math.cos((offset * angle * Math.PI) / 180) > 0.1;

            // Do not fly across the screen when jumping from end to end
            const wraps = Math.abs(offset - before) > count / 2;
            const image = getImage(item);

            return (
              <div
                key={getKey(item)}
                role="button"
                tabIndex={activeCard ? 0 : -1}
                aria-label={getLabel(item)}
                aria-hidden={!visible}
                onClick={() => handleCardClick(index)}
                onKeyDown={(e) => {
                  if (
                    activeCard &&
                    (e.key === "Enter" || e.key === " ")
                  ) {
                    e.preventDefault();
                    onSelect(item);
                  }
                }}
                className="group"
                style={{
                  position: "absolute",
                  inset: 0,
                  width: cardWidth,
                  height: CARD_HEIGHT,

                  transform: isLaptop
                    ? `translateX(${place.x}px) translateZ(${place.z}px) rotateY(${place.rotate}deg)`
                    : `rotateY(${index * angle}deg) translateZ(${radius}px)`,

                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",

                  opacity: isLaptop && !visible ? 0 : 1,
                  zIndex: 10 - Math.abs(offset),
                  pointerEvents: visible ? "auto" : "none",

                  display: "flex",
                  flexDirection: "column",

                  background: "#ffffff",
                  border: "1px solid #e5e7eb",
                  borderTop: "4px solid #c49a35",
                  borderRadius: 16,
                  overflow: "hidden",

                  boxShadow: activeCard
                    ? "0 15px 40px rgba(0,0,0,.25)"
                    : "0 8px 22px rgba(0,0,0,.16)",

                  cursor: "pointer",
                  textAlign: "left",

                  transition:
                    isLaptop && !wraps
                      ? "transform .7s, opacity .7s, box-shadow .4s"
                      : "box-shadow .4s",
                }}
              >

                {/* IMAGE */}

                {renderCard ? (
                  renderCard(item)
                ) : (
                  <>
                    {image ? (
                      <div className="w-full h-[190px] p-2 shrink-0">
                        <img
                          src={image}
                          alt={getLabel(item)}
                          draggable="false"
                          className="
                            w-full h-full
                            object-cover
                            rounded-xl
                            transition-transform
                            duration-700
                            group-hover:scale-105
                          "
                        />
                      </div>
                    ) : (
                      <div className="
                        w-full h-[190px]
                        flex items-center justify-center
                        bg-[#f4f1ea]
                        text-[#176b58]
                        font-bold text-xl
                        text-center p-4
                      ">
                        {getLabel(item)}
                      </div>
                    )}

                    {/* CARD INFORMATION */}

                    <div className="p-4 flex flex-col flex-1">

                      <h3 className="
                        text-lg font-bold
                        text-[#14213d]
                        line-clamp-2
                      ">
                        {getLabel(item)}
                      </h3>

                      <p className="text-sm text-gray-500 mt-2">
                        {item.count ?? 0} members
                      </p>

                      {item.keywords?.length > 0 && (
                        <p className="
                          text-xs text-gray-500
                          mt-3 line-clamp-2
                        ">
                          {item.keywords.join(", ")}
                        </p>
                      )}

                      <span className="
                        mt-auto pt-4
                        text-sm font-semibold
                        text-[#176b58]
                      ">
                        Explore →
                      </span>

                    </div>
                  </>
                )}

              </div>
            );
          })}

        </div>
      </div>

      {/* NAVIGATION BUTTONS */}

      <div className="
        flex flex-wrap
        justify-center items-center
        gap-3 mt-4
      ">

        <button
          type="button"
          aria-label="Previous category"
          style={buttonStyle}
          onClick={previous}
        >
          ←
        </button>

        <select
          aria-label="Select category"
          value={selectedIndex}
          onChange={(e) => goTo(Number(e.target.value))}
          style={{
            ...buttonStyle,
            maxWidth: "min(280px, 65vw)",
            fontSize: 14,
          }}
        >
          {items.map((item, index) => (
            <option key={getKey(item)} value={index}>
              {getLabel(item)}
            </option>
          ))}
        </select>

        <button
          type="button"
          aria-label="Next category"
          style={buttonStyle}
          onClick={next}
        >
          →
        </button>

      </div>

      {/* POSITION INDICATOR */}

      <p className="text-center text-xs text-gray-500 mt-3">
        {selectedIndex + 1} / {count}
      </p>

      <p className="text-center text-xs text-gray-400 mt-1">
        Swipe or drag to rotate
      </p>

    </div>
  );
}