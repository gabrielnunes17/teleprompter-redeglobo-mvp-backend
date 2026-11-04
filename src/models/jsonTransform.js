export function omitInternalMetadata(_document, value) {
  delete value.createdAt;
  delete value.updatedAt;
  delete value.__v;
  return value;
}
