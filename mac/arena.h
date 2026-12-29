#include <stdint.h>
#include <stddef.h>
uint32_t snake_start(int32_t *state, size_t count, int32_t seed);
uint32_t snake_seat(int32_t *state, size_t count, uint32_t index, int32_t role);
uint32_t snake_step(int32_t *state, size_t count, const int32_t *cosines, size_t length);
