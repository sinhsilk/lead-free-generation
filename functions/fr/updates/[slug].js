import { serveBundledArticle } from "../../_lib/article-bundle.js";
export const onRequestGet = (context) => serveBundledArticle(context, "fr");
export const onRequestHead = (context) => serveBundledArticle(context, "fr");
