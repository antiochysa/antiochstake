const lucideIcons = require("@grimlink/eleventy-plugin-lucide-icons");
const yaml = require("js-yaml");

module.exports = (eleventyConfig) => {
    // DATA EXTENSIONS
    eleventyConfig.addDataExtension("yml,yaml", (contents) => yaml.load(contents));
    // PASSTHROUGH
    eleventyConfig.setServerPassthroughCopyBehavior("passthrough");
    eleventyConfig.setServerOptions({
        watch: ["src/css/output.css"],
    });
    eleventyConfig.addPassthroughCopy("src/images");
    eleventyConfig.addPassthroughCopy("src/css/output.css");
    eleventyConfig.addPassthroughCopy("src/js");
    if (process.argv.includes("--serve")) {
        eleventyConfig.addPassthroughCopy({ "calendar/stake-events.json": "stake-events.json" });
    }

    // PLUGINS
    eleventyConfig.addPlugin(lucideIcons);

    // FILTERS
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