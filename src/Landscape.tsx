export function Landscape() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 200"
      preserveAspectRatio="xMaxYMax slice"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    >
      <defs>
        <linearGradient id="sky" x2="1" y2="0.4">
          <stop stopColor="#093f41" />
          <stop offset=".52" stopColor="#126460" />
          <stop offset="1" stopColor="#72bda0" />
        </linearGradient>
        <linearGradient id="fog">
          <stop stopColor="#073e3c" />
          <stop offset=".75" stopColor="#073e3c" stopOpacity="0" />
        </linearGradient>
        <path
          id="fir"
          d="M0 0l-7 18 4-2-8 15 6-2-10 17 13-2v10h4V44l13 2-10-17 6 2-8-15 4 2Z"
        />
      </defs>
      <path fill="url(#sky)" d="M0 0h400v200H0z" />
      <circle cx="317" cy="70" r="50" fill="#f8eea7" opacity=".14" />
      <circle cx="317" cy="70" r="35" fill="#ffdf94" />
      <path
        fill="#9cd6af"
        d="M160 120l85-48 15 6 24-18 55 42 46-44 15 16v126H160"
      />
      <path fill="#58a78f" d="M150 145L258 83l19 10 14-7 40 25 69-40v129H150" />
      <path fill="#2d8777" d="M0 135Q120 75 265 119T400 95v105H0" />
      <path fill="#a5dfba" d="M200 128h200v72H200z" />
      <path
        fill="#fbe5a2"
        d="M290 130h55l-34 3h22l-7 2h-30l24-3zM301 139h47l-32 2zM282 147h53l-20 2z"
      />
      <path
        fill="#12635c"
        d="M0 124q120-48 300 12l-75 3 64 11-120 8H0M400 100l-80 33 80 12Z"
      />
      <path
        fill="#073f3e"
        d="M0 125q175-10 320 75H0M400 130l-126 43 65 7-35 20h96"
      />
      {[217, 233, 254, 350, 368, 383, 399].map((x, i) => (
        <use
          key={x}
          href="#fir"
          fill="#073f3e"
          transform={
            "translate(" +
            x +
            " " +
            [99, 121, 135, 111, 86, 61, 95][i] +
            ") scale(" +
            [1.4, 1, 0.7, 1.25, 1.8, 2.3, 1.6][i] +
            ")"
          }
        />
      ))}
      <path
        stroke="#164c48"
        fill="none"
        strokeWidth="1.7"
        d="M247 45q5-2 9 3 2-6 8-6m1-11q4 0 6 3 2-4 7-4"
      />
      <path fill="url(#fog)" d="M0 0h400v200H0z" />
    </svg>
  );
}
