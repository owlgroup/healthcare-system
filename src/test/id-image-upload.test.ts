import { describe, expect, it } from "vitest";
import {
  ID_IMAGE_MAX_BYTES,
  ID_IMAGE_SIZE_ERROR,
  ID_IMAGE_TYPE_ERROR,
  isAllowedIdImageFile,
  isIdImageWithinSizeLimit,
} from "@/lib/id-image-upload";

function file(name: string, type: string) {
  return new File(["x"], name, { type });
}

describe("isAllowedIdImageFile", () => {
  it("should accept JPEG and PNG images", () => {
    expect(isAllowedIdImageFile(file("front.jpg", "image/jpeg"))).toBe(true);
    expect(isAllowedIdImageFile(file("front.jpeg", "image/jpeg"))).toBe(true);
    expect(isAllowedIdImageFile(file("front.png", "image/png"))).toBe(true);
  });

  it("should reject PDF by MIME type (PAT-PRP-005)", () => {
    expect(isAllowedIdImageFile(file("cccd.pdf", "application/pdf"))).toBe(false);
  });

  it("should reject PDF by file extension when MIME is empty", () => {
    expect(isAllowedIdImageFile(file("cccd.pdf", ""))).toBe(false);
  });

  it("should accept JPG/PNG by extension when MIME is empty", () => {
    expect(isAllowedIdImageFile(file("front.jpg", ""))).toBe(true);
    expect(isAllowedIdImageFile(file("front.jpeg", ""))).toBe(true);
    expect(isAllowedIdImageFile(file("front.png", ""))).toBe(true);
  });

  it("should reject other image and document types", () => {
    expect(isAllowedIdImageFile(file("front.webp", "image/webp"))).toBe(false);
    expect(isAllowedIdImageFile(file("front.gif", "image/gif"))).toBe(false);
    expect(isAllowedIdImageFile(file("front.bmp", "image/bmp"))).toBe(false);
    expect(isAllowedIdImageFile(file("front.heic", "image/heic"))).toBe(false);
  });
});

describe("ID_IMAGE_TYPE_ERROR", () => {
  it("should use the PAT-PRP-005 warning copy", () => {
    expect(ID_IMAGE_TYPE_ERROR).toBe("Chỉ chấp nhận file ảnh (JPG, JPEG, PNG)");
  });
});

describe("isIdImageWithinSizeLimit (PAT-PRF-005)", () => {
  it("should accept files at or under 10MB", () => {
    expect(isIdImageWithinSizeLimit(file("ok.jpg", "image/jpeg"))).toBe(true);
    const atLimit = file("ok.jpg", "image/jpeg");
    Object.defineProperty(atLimit, "size", { value: ID_IMAGE_MAX_BYTES });
    expect(isIdImageWithinSizeLimit(atLimit)).toBe(true);
  });

  it("should reject files over 10MB", () => {
    const big = file("big.jpg", "image/jpeg");
    Object.defineProperty(big, "size", { value: ID_IMAGE_MAX_BYTES + 1 });
    expect(isIdImageWithinSizeLimit(big)).toBe(false);
  });
});

describe("ID_IMAGE_SIZE_ERROR", () => {
  it("should use the PAT-PRF-005 size message", () => {
    expect(ID_IMAGE_SIZE_ERROR).toBe("File quá lớn. Vui lòng chọn file dưới 10MB.");
  });
});
