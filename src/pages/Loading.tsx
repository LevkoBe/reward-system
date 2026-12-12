import { Box, Spinner } from "@levkobe/c7one-dev";

export function Loading() {
  return (
    <Box width="fill" height="fill" className="c7-center">
      <Spinner size="lg" />
    </Box>
  );
}
