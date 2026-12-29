import { cn } from '@/lib/utils';

/**
 * The tab bar's own icons.
 *
 * From one family, so the four tabs read as one set of four things rather than
 * four icons that happen to sit together. Inlined because they are on every
 * screen in the app and a request for a 24-pixel picture is a request that
 * shows as a hole.
 *
 * Each glyph is drawn in two parts: the outline, which is always there, and
 * the ink, which arrives when the tab does. That is why the shapes are not one
 * path each — a single path can be traced on, but it cannot fill in, and the
 * difference between an icon that lights up and one that merely appears is
 * whether its inside changed.
 *
 * `pathLength={1}` is load-bearing: it lets the trace in `app/globals.css` talk
 * about "all of this shape" without anybody having to measure how long the
 * shape actually is.
 */

function Glyph({
  className,
  label,
  active,
  children,
}: {
  className?: string;
  label?: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 256 256"
      className={cn('size-[1.15rem] shrink-0', active && 'tab-ink', className)}
      fill="currentColor"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {children}
    </svg>
  );
}

/** The outline: traced on arrival, and the only thing an idle tab draws. */
function Outline({ d }: { d: string }) {
  return <path d={d} pathLength={1} data-ink />;
}

/**
 * The inside, arriving a beat behind the trace and leaving the same way.
 *
 * A transition rather than a keyframe animation, and that is the whole of the
 * fix: an animation only plays when it is applied, so the icon lit up on the
 * way in and went out like a bulb on the way back. A transition is a thing
 * with two directions.
 */
function Fill({
  d,
  active,
  rule,
}: {
  d: string;
  active?: boolean;
  /** even-odd where the shape has a hole that has to stay a hole. */
  rule?: 'evenodd';
}) {
  return (
    <path
      d={d}
      fillRule={rule}
      className={cn(
        'transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out-soft)]',
        // In behind the trace, out in front of it: arriving, the outline is
        // drawn first and the inside follows; leaving, there is no trace to
        // wait for.
        active ? 'opacity-100 delay-[0.26s]' : 'opacity-0',
      )}
    />
  );
}

/**
 * The lines that have to become holes.
 *
 * Painted while the glyph is hollow, gone by the time it is solid, and the
 * mask under them is on in both states so there is never a frame where the
 * fill has arrived and the knockout has not.
 */
function Seams({
  d,
  active,
  className,
  ...rest
}: {
  d: string;
  active?: boolean;
  className?: string;
} & React.SVGProps<SVGPathElement>) {
  return (
    <path
      {...rest}
      d={d}
      className={cn(
        'transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out-soft)]',
        active ? 'opacity-0' : 'opacity-100 delay-[0.26s]',
        className,
      )}
    />
  );
}

/* -------------------------------------------------------------------------- */

const CLOVER_OUTLINE =
  'M211.66,165.54C225.16,159.7,232,144.37,232,120s-6.84-39.7-20.34-45.55c-11.65-5-27.24-2.23-46.46,8.35,10.58-19.22,13.39-34.81,8.35-46.46C167.7,22.84,152.37,16,128,16S88.3,22.84,82.45,36.34c-5,11.65-2.23,27.24,8.35,46.45C71.58,72.22,56,69.4,44.34,74.45,30.84,80.3,24,95.63,24,120s6.84,39.7,20.34,45.54A31,31,0,0,0,56.8,168c9.6,0,21-3.62,34-10.79C80.22,176.41,77.41,192,82.45,203.65,88.3,217.15,103.63,224,128,224s39.7-6.85,45.55-20.35a32.24,32.24,0,0,0,2.34-15c10.45,16.23,19.64,34.48,24.35,53.33A8,8,0,0,0,208,248a8.13,8.13,0,0,0,1.95-.24,8,8,0,0,0,5.82-9.7c-6.94-27.76-22.27-53.8-37.86-74.79Q189.68,168,199.2,168A31,31,0,0,0,211.66,165.54ZM205.29,89.14C214.14,93,216,108,216,120s-1.86,27-10.7,30.86c-8.36,3.63-23.52-1.31-42.68-13.91a243.4,243.4,0,0,1-22.54-17C158.49,104.37,190.4,82.68,205.29,89.14ZM97.14,42.7C101,33.86,116,32,128,32s27,1.86,30.86,10.7c3.63,8.36-1.31,23.52-13.91,42.68a243.4,243.4,0,0,1-17,22.54C112.37,89.51,90.69,57.59,97.14,42.7ZM50.71,150.86C41.86,147,40,132,40,120s1.86-27,10.7-30.86A15.64,15.64,0,0,1,57,88c8.75,0,21.34,5.17,36.4,15.07a243.4,243.4,0,0,1,22.54,17C97.51,135.62,65.59,157.32,50.71,150.86Zm108.15,46.43C155,206.14,140,208,128,208s-27-1.86-30.86-10.7c-3.63-8.36,1.31-23.52,13.91-42.68a243.4,243.4,0,0,1,17-22.54C143.63,150.49,165.31,182.41,158.86,197.29Z';

/** The four leaf interiors, which is what fills when Explore is where you are. */
/**
 * The whole clover as one solid, which is what Explore fills with.
 *
 * The outer contour on its own, so the lines between the leaves go with
 * it — a filled clover still carrying its own inner outline reads as four
 * leaves that have been coloured in rather than as one shape.
 */
const CLOVER_SOLID =
  'M211.66,165.54C225.16,159.7,232,144.37,232,120s-6.84-39.7-20.34-45.55c-11.65-5-27.24-2.23-46.46,8.35,10.58-19.22,13.39-34.81,8.35-46.46C167.7,22.84,152.37,16,128,16S88.3,22.84,82.45,36.34c-5,11.65-2.23,27.24,8.35,46.45C71.58,72.22,56,69.4,44.34,74.45,30.84,80.3,24,95.63,24,120s6.84,39.7,20.34,45.54A31,31,0,0,0,56.8,168c9.6,0,21-3.62,34-10.79C80.22,176.41,77.41,192,82.45,203.65,88.3,217.15,103.63,224,128,224s39.7-6.85,45.55-20.35a32.24,32.24,0,0,0,2.34-15c10.45,16.23,19.64,34.48,24.35,53.33A8,8,0,0,0,208,248a8.13,8.13,0,0,0,1.95-.24,8,8,0,0,0,5.82-9.7c-6.94-27.76-22.27-53.8-37.86-74.79Q189.68,168,199.2,168A31,31,0,0,0,211.66,165.54Z';

/**
 * Where the leaves meet, as a line cut out of the solid rather than drawn on
 * it. Everything after the outer contour: the four leaf interiors.
 */
const CLOVER_SEAMS = CLOVER_OUTLINE.slice(CLOVER_OUTLINE.indexOf('M205.29'));

/** Explore: four leaves, which is a thing you go looking for. */
export function CloverIcon({ className, label, active }: { className?: string; label?: string; active?: boolean }) {
  return (
    <Glyph className={className} label={label} active={active}>
      {/* Filled, the clover is one shape and the lines between its leaves have
          to be gaps in it. Painting them the colour behind would be a guess at
          what is behind — the tab's pill is translucent and sits on artwork —
          so they are knocked out of the shape with a mask and whatever is back
          there shows through, which is what negative space means. */}
      <mask id="tab-clover-seams" maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">
        <rect width="256" height="256" fill="#fff" />
        <path d={CLOVER_SEAMS} fill="none" stroke="#000" strokeWidth="13" strokeLinejoin="round" />
      </mask>
      <g mask="url(#tab-clover-seams)">
        <Fill d={CLOVER_SOLID} active={active} />
        <Outline d={CLOVER_OUTLINE} />
      </g>
    </Glyph>
  );
}

/* -------------------------------------------------------------------------- */

/** The frame, cut hollow, plus the cross that splits it into four. */
const GRID_FRAME =
  'M200,40H56A16,16,0,0,0,40,56V200a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm0,160H56V56H200Z';
const GRID_PANES = 'M56,56H120V120H56ZM136,56H200V120H136ZM56,136H120V200H56ZM136,136H200V200H136Z';
const GRID_BARS = 'M120,56H136V200H120ZM56,120H200V136H56Z';

/** Collection: four panes, which is what a shelf looks like. */
export function GridIcon({ className, label, active }: { className?: string; label?: string; active?: boolean }) {
  return (
    <Glyph className={className} label={label} active={active}>
      {/* The panes go solid and the dividers go away, so what you are standing
          on reads as one filled shelf rather than four tiles. */}
      <Fill d={GRID_PANES} active={active} />
      <Seams d={GRID_BARS} active={active} />
      <Outline d={GRID_FRAME} />
    </Glyph>
  );
}

/* -------------------------------------------------------------------------- */

const COIN_OUTLINE =
  'M207.58,63.84C186.85,53.48,159.33,48,128,48S69.15,53.48,48.42,63.84,16,88.78,16,104v48c0,15.22,11.82,29.85,32.42,40.16S96.67,208,128,208s58.85-5.48,79.58-15.84S240,167.22,240,152V104C240,88.78,228.18,74.15,207.58,63.84ZM128,64c62.64,0,96,23.23,96,40s-33.36,40-96,40-96-23.23-96-40S65.36,64,128,64Zm-8,95.86v32c-19-.62-35-3.42-48-7.49V153.05A203.43,203.43,0,0,0,120,159.86Zm16,0a203.43,203.43,0,0,0,48-6.81v31.31c-13,4.07-29,6.87-48,7.49ZM32,152V133.53a82.88,82.88,0,0,0,16.42,10.63c2.43,1.21,5,2.35,7.58,3.43V178C40.17,170.16,32,160.29,32,152Zm168,26V147.59c2.61-1.08,5.15-2.22,7.58-3.43A82.88,82.88,0,0,0,224,133.53V152C224,160.29,215.83,170.16,200,178Z';

/**
 * Everything but the face of the top coin.
 *
 * The outer silhouette with the top ellipse punched out of it, read even-odd.
 * Clipping a band off the bottom instead left the rim unfilled where it turns
 * at the sides — and the face has to stay hollow, because a stack filled right
 * to the top is a cylinder, not money.
 */
const COIN_RIM =
  'M207.58,63.84C186.85,53.48,159.33,48,128,48S69.15,53.48,48.42,63.84,16,88.78,16,104v48c0,15.22,11.82,29.85,32.42,40.16S96.67,208,128,208s58.85-5.48,79.58-15.84S240,167.22,240,152V104C240,88.78,228.18,74.15,207.58,63.84ZM128,64c62.64,0,96,23.23,96,40s-33.36,40-96,40-96-23.23-96-40S65.36,64,128,64Z';

/**
 * Where one coin ends and the next begins: the four seams down the stack.
 *
 * Everything in the outline after the silhouette and the top face. Painted,
 * they are the lines that make a stack a stack; filled solid they are the
 * same green as everything around them and the stack becomes a cylinder.
 */
const SEAM_AT = 'm-8,95.86';
const SEAM_INDEX = COIN_OUTLINE.indexOf(SEAM_AT);

/**
 * The seams, lifted out of the outline.
 *
 * That subpath opens with a *relative* moveto — eight left and ninety-six down
 * from where the top face closed, at 128,64 — so a slice has to put the
 * absolute equivalent back on the front. Without it the browser rejects the
 * whole path and draws nothing, which is a stack of coins with no coins in it.
 */
const COIN_SEAMS = `M120,159.86${COIN_OUTLINE.slice(SEAM_INDEX + SEAM_AT.length)}`;

/** The silhouette and the top face, which is what the trace draws. */
const COIN_SHELL = COIN_OUTLINE.slice(0, SEAM_INDEX);

/** Cash: a stack of coins seen from the side. */
export function CoinIcon({ className, label, active }: { className?: string; label?: string; active?: boolean }) {
  return (
    <Glyph className={className} label={label} active={active}>
      {/* Filled, the rim is one shape and the seams have to be gaps in it —
          the same arrangement as the clover's leaves and the shelf's
          dividers. Knocked out with a mask rather than painted the colour
          behind, because the pill is translucent and sits on artwork, so
          "the colour behind" is a guess. */}
      {/* The seams as holes in the solid, by the even-odd rule rather than by
          a mask. Even-odd takes the subpaths out of the shape itself, which is
          one fewer element, one fewer id, and the same negative space: what is
          behind the tab bar shows through the gaps, which over a translucent
          pill sitting on artwork is the only honest answer to "what colour is
          a line that is not there". */}
      <Fill d={`${COIN_RIM} ${COIN_SEAMS}`} active={active} rule="evenodd" />
      {/* The painted seams fade out exactly as the fill arrives, so the holes
          appear underneath them rather than after them. */}
      <Seams d={COIN_SEAMS} active={active} />
      <Outline d={COIN_SHELL} />
    </Glyph>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * Community: a panda.
 *
 * The odd one out, and deliberately. The other three glyphs are Phosphor
 * outlines at 256 units, filled shapes whose insides arrive when the tab does;
 * this one is a Lucide drawing at 24, made of strokes. Keeping its own box
 * rather than redrawing it at ten and two-thirds times the size is the only
 * way the line weight stays the line weight.
 *
 * Which means it cannot use `tab-ink` — that animation sets a stroke width of
 * nine, which at this scale is wider than the animal. It traces with
 * `tab-traced` instead and fills the same way everything else does.
 *
 * Active, the head goes solid and the markings become holes in it: the eye
 * patches, the nose, the two notches at the ears. A panda is its negative
 * space, so painting them the colour behind would be a guess at what is behind
 * — and the pill is translucent over artwork. They are masked out, and
 * whatever is back there shows through. The drawn markings fade out on exactly
 * the beat the fill arrives; leaving them painted would put the brand green in
 * the four places a panda is defined by not having any.
 */

/** The head. The only closed shape, and so the only thing that can fill. */
const PANDA_HEAD =
  'M2 14.5C2 19.47 6.48 22 12 22s10-2.53 10-7.5a10 10 0 0 0-1.3-4.83 4.5 4.5 0 1 0-7.05-5.5 8 8 0 0 0-3.3 0 4.5 4.5 0 1 0-7.04 5.5A10 10 0 0 0 2 14.5';

/** Everything that is a marking rather than an edge. */
const PANDA_MARKS = [
  'M11.25 17.25h1.5L12 18z',
  'm15 12 2 2',
  'm9 12-2 2',
  'M17.902 6.599a8 8 0 0 0-.5-.5',
  'M6.099 6.599a8 8 0 0 1 .5-.5',
];

export function PandaIcon({ className, label, active }: { className?: string; label?: string; active?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn('size-[1.15rem] shrink-0', active && 'tab-traced', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <mask id="tab-panda-marks" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="#fff" />
        {/* A touch heavier than the drawn line, so the markings still read as
            markings at eighteen pixels rather than closing up. */}
        <g stroke="#000" strokeWidth={2.6}>
          {PANDA_MARKS.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </mask>

      <path
        d={PANDA_HEAD}
        fill="currentColor"
        stroke="none"
        mask="url(#tab-panda-marks)"
        className={cn(
          'transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out-soft)]',
          active ? 'opacity-100 delay-[0.26s]' : 'opacity-0',
        )}
      />

      <path d={PANDA_HEAD} data-trace pathLength={1} />
      {/* The markings are drawn while the head is hollow and fade out as it
          fills, which is when the mask has made holes of them. Painting them
          over a filled head puts the brand green exactly where the eyes,
          ears and nose are supposed to be nothing at all. */}
      {PANDA_MARKS.map((d) => (
        <Seams key={d} d={d} active={active} pathLength={1} {...(active ? {} : { 'data-trace': true })} />
      ))}
    </svg>
  );
}
