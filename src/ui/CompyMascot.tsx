import React from "react";

type Props = {
  size?: number;
  className?: string;
  mood?: "happy" | "thinking" | "wave";
};

/** Original little dinosaur, drawn in SVG to stay crisp at every size. */
export function CompyMascot({
  size = 96,
  className = "",
  mood = "happy",
}: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="81" cy="146" rx="47" ry="7" fill="#355C48" opacity=".10" />
      <path
        d="M54 93C34 92 27 110 12 105C13 125 35 133 55 119"
        fill="#87AF89"
        stroke="#355C48"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M50 66L41 59L48 48L59 53M58 41L54 30L67 25L73 36M78 29L81 17L94 22L94 34"
        fill="#C4D7A0"
        stroke="#355C48"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M45 77C41 56 50 33 74 29C96 25 112 37 113 52C135 51 147 61 145 78C144 91 131 98 107 96L113 112C121 127 112 142 101 143H56C42 143 37 132 41 116L45 77Z"
        fill="#99BE91"
        stroke="#355C48"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M61 99C68 94 82 96 90 103C101 112 101 133 90 142H60C52 134 52 108 61 99Z"
        fill="#E8EBD1"
      />
      <path
        d="M45 124L43 136C43 142 48 145 54 145H66C71 145 73 140 69 137L64 134M92 127L94 137C94 142 99 145 105 145H116C121 145 123 140 119 137L111 133"
        fill="#99BE91"
        stroke="#355C48"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {mood === "wave" ? (
        <path
          d="M51 97C41 89 34 78 30 83C26 88 32 105 44 110"
          fill="#99BE91"
          stroke="#355C48"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M52 99C46 106 47 114 55 115L65 111"
          fill="#99BE91"
          stroke="#355C48"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      )}
      <path
        d="M96 101C104 104 106 111 99 115L90 112"
        fill="#99BE91"
        stroke="#355C48"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <ellipse cx="81" cy="62" rx="6" ry="8" fill="#294336" />
      <ellipse cx="120" cy="65" rx="5" ry="7" fill="#294336" />
      <circle cx="83" cy="59" r="2" fill="white" />
      <circle cx="122" cy="63" r="1.7" fill="white" />
      <ellipse cx="71" cy="77" rx="7" ry="4" fill="#DCA394" opacity=".75" />
      <ellipse cx="130" cy="79" rx="6" ry="3.5" fill="#DCA394" opacity=".75" />
      {mood === "thinking" ? (
        <path
          d="M95 79H104"
          stroke="#355C48"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M91 78C96 84 105 84 110 78"
          stroke="#355C48"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      <path
        d="M54 89C70 96 86 97 104 93L104 103C84 107 68 103 54 99V89Z"
        fill="#9382BC"
        stroke="#655486"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M65 102L61 117L73 114L77 104"
        fill="#9382BC"
        stroke="#655486"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {mood === "wave" && (
        <path
          d="M20 71L15 66M31 67L30 59"
          stroke="#C8A35F"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
