const lucideIcons = require("@grimlink/eleventy-plugin-lucide-icons");
const yaml = require("js-yaml");

module.exports = (eleventyConfig) => {
    eleventyConfig.addPassthroughCopy("src/images");
    eleventyConfig.addPassthroughCopy(".htaccess");
    eleventyConfig.setWatchThrottleWaitTime(100); // gives tailwind time to compile

    eleventyConfig.addPlugin(lucideIcons);
    eleventyConfig.addDataExtension("yaml", (contents) => yaml.load(contents));

    eleventyConfig.addFilter("map", (location) => {
        const url = new URL("https://www.google.com/maps/search/");
        url.searchParams.append("api", "1")
        url.searchParams.append("query", location.address)
        url.searchParams.append("query_place_id", location.maps_id)
        return url.href
    })
    eleventyConfig.addFilter("imgalt", (filename) => 
            filename.split("/").at(-1).split(".").at(0).replace("_", " "))

    return {
        dir: {
            input: "src",
            output: "_site"
        }
    }
};