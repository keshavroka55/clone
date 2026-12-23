import prisma from "../../prisma.js";

const normalize = (value) => String(value ?? "").trim();

const validatePayload = (data) => {
  const storeName = normalize(data.storeName);
  const address = normalize(data.address);
  const phone = normalize(data.phone);
  const pan = normalize(data.pan);

  if (!storeName || !address || !phone || !pan) {
    throw new Error("storeName, address, phone and pan are required");
  }

  return { storeName, address, phone, pan };
};

export const getMyStoreProfile = async (userId) => {
  return prisma.storeProfile.findUnique({
    where: { userId },
  });
};

export const upsertMyStoreProfile = async (userId, data) => {
  const payload = validatePayload(data);

  return prisma.storeProfile.upsert({
    where: { userId },
    update: payload,
    create: {
      userId,
      ...payload,
    },
  });
};
