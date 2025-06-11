export const entries = [
  {
    filePath: './src/types.export.ts',
    outFile: './dist/types.d.ts',
    output: {
      noBanner: true,
      respectPreserveConstEnum: true,
      exportReferencedTypes: false,
    },
  },
];

export const compilationOptions = {
  preferredConfigPath: './tsconfig.json',
  followSymlinks: true,
};
