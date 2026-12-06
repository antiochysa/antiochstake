const defaultTheme = require('tailwindcss/defaultTheme')


/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ["./src/**/*.njk", "./src/js/**/*.js"],
    plugins: [require("daisyui")],
    theme: {
      extend: {
        fontFamily: {
            sans: ['Inter', ...defaultTheme.fontFamily.sans],
            serif: ['Merriweather', ...defaultTheme.fontFamily.serif],
        }
      },
    },
    daisyui: {
      themes: [
        {
          light: {
            ...require("daisyui/src/theming/themes")["light"],
            primary: "#007CA3",
            "base-200": "#FAFAFA"
          },
        },
      ],
    },
  };