import type { Preview } from "@storybook/react-vite";

export const directionGlobal = {
  description: "Writing direction",
  toolbar: {
    title: "Direction",
    items: [
      { value: "ltr", title: "Left to right" },
      { value: "rtl", title: "Right to left" },
    ],
  },
} satisfies NonNullable<Preview["globalTypes"]>[string];
