const lucideIcons = require("@grimlink/eleventy-plugin-lucide-icons");
const yaml = require("js-yaml");

module.exports = (eleventyConfig) => {
    eleventyConfig.addPassthroughCopy("public/images");
    eleventyConfig.setWatchThrottleWaitTime(100); // gives tailwind time to compile

    eleventyConfig.addPlugin(lucideIcons);
    eleventyConfig.addDataExtension("yaml", (contents) => yaml.load(contents));

    eleventyConfig.addFilter("map", (address) => 
            "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address))
    eleventyConfig.addFilter("imgalt", (filename) => 
            filename.split("/").at(-1).split(".").at(0).replace("_", " "))

    return {
        dir: {
            input: "pages",
            includes: "../_includes",
            data: "../_data",
            output: "_site"
        }
    }
};