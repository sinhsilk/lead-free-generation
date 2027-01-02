import { serveBundledArticle } from "../../_lib/article-bundle.js";
export const onRequestGet = (context) => serveBundledArticle(context, "zh");
export const onRequestHead = (context) => serveBundledArticle(context, "zh");
