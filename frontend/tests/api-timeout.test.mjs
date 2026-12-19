import test from "node:test";
import assert from "node:assert/strict";
import {api, AUTH_TIMEOUT_MS} from "../src/api.js";

test("authentication requests time out without changing upload limits", async () => {
    const adapter = async config => ({data: config.timeout, status: 200, statusText: "OK", headers: {}, config});
    assert.equal(AUTH_TIMEOUT_MS, 90000);
    assert.equal((await api.get("/auth/me", {adapter})).data, AUTH_TIMEOUT_MS);
    assert.equal((await api.post("/auth/login", {}, {adapter})).data, AUTH_TIMEOUT_MS);
    assert.equal((await api.get("/auth/me", {adapter, timeout: 5000})).data, 5000);
    assert.equal((await api.post("/documents/upload", {}, {adapter})).data, 0);
});
