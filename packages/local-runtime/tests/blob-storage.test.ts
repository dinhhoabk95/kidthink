import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  getActiveObjectStorageDriver,
  setActiveObjectStorageDriver,
} from "@mindkid/storage";
import { afterEach, describe, expect, it } from "vitest";
import { installLocalBlobStorage } from "#src/blob-storage";

const BYTES = new Uint8Array([1, 2, 3, 4]);

describe("dev blobs = driver D1 blobs trên SQLite (cùng đường với mindkid-blobs)", () => {
  afterEach(() => {
    setActiveObjectStorageDriver(undefined);
  });

  it("ghi rồi đọc lại đúng byte và content type", async () => {
    const handle = installLocalBlobStorage(":memory:");
    const driver = getActiveObjectStorageDriver();
    await driver?.putObject({
      bucket: "private",
      key: "proof/a.webp",
      body: BYTES,
      contentType: "image/webp",
    });
    const got = await driver?.getObject("private", "proof/a.webp");
    expect(got?.contentType).toBe("image/webp");
    expect(Array.from(got?.body ?? [])).toEqual(Array.from(BYTES));
    handle.close();
  });

  it("blob hết hạn bị xoá khi đọc", async () => {
    const handle = installLocalBlobStorage(":memory:");
    const driver = getActiveObjectStorageDriver();
    await driver?.putObject({
      bucket: "private",
      key: "old",
      body: BYTES,
      contentType: "application/pdf",
      expiresAt: new Date(Date.now() - 1000),
    });
    expect(await driver?.getObject("private", "old")).toBeUndefined();
    handle.close();
  });

  it("sống qua restart khi dùng file (khác driver in-memory)", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mk-blobs-"));
    const file = path.join(dir, "blobs.sqlite");
    const first = installLocalBlobStorage(file);
    await getActiveObjectStorageDriver()?.putObject({
      bucket: "private",
      key: "keep",
      body: BYTES,
      contentType: "image/png",
    });
    first.close();
    const second = installLocalBlobStorage(file);
    const got = await getActiveObjectStorageDriver()?.getObject(
      "private",
      "keep"
    );
    expect(got?.contentType).toBe("image/png");
    second.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
