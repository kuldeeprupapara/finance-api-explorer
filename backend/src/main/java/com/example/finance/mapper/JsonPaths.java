package com.example.finance.mapper;

import com.fasterxml.jackson.databind.JsonNode;

/**
 * Defensive JsonNode accessors. Yahoo's unofficial responses omit fields
 * constantly, so every read here tolerates missing/null nodes instead of throwing.
 */
public final class JsonPaths {

    private JsonPaths() {
    }

    public static JsonNode at(JsonNode node, String... path) {
        JsonNode current = node;
        for (String p : path) {
            if (current == null || current.isMissingNode() || current.isNull()) {
                return null;
            }
            current = current.path(p);
        }
        return (current == null || current.isMissingNode()) ? null : current;
    }

    public static String text(JsonNode node, String... path) {
        JsonNode n = at(node, path);
        return (n == null || n.isNull()) ? null : n.asText(null);
    }

    public static Double number(JsonNode node, String... path) {
        JsonNode n = at(node, path);
        return (n == null || n.isNull() || !n.isNumber()) ? null : n.asDouble();
    }

    public static Long longVal(JsonNode node, String... path) {
        JsonNode n = at(node, path);
        return (n == null || n.isNull() || !n.isNumber()) ? null : n.asLong();
    }

    public static Integer intVal(JsonNode node, String... path) {
        JsonNode n = at(node, path);
        return (n == null || n.isNull() || !n.isNumber()) ? null : n.asInt();
    }

    public static Boolean boolVal(JsonNode node, String... path) {
        JsonNode n = at(node, path);
        return (n == null || n.isNull()) ? null : n.asBoolean();
    }

    /** Yahoo wraps many fundamentals fields as {"raw": 1.23, "fmt": "1.23"}. */
    public static Double raw(JsonNode node, String... path) {
        JsonNode n = at(node, path);
        if (n == null) return null;
        JsonNode rawNode = n.path("raw");
        if (!rawNode.isMissingNode() && !rawNode.isNull() && rawNode.isNumber()) {
            return rawNode.asDouble();
        }
        return n.isNumber() ? n.asDouble() : null;
    }

    public static Long rawLong(JsonNode node, String... path) {
        JsonNode n = at(node, path);
        if (n == null) return null;
        JsonNode rawNode = n.path("raw");
        if (!rawNode.isMissingNode() && !rawNode.isNull() && rawNode.isNumber()) {
            return rawNode.asLong();
        }
        return n.isNumber() ? n.asLong() : null;
    }
}
