/**
 * Showcase review: the classic Two Sum problem solved three ways. Its author account is shown as
 * the review's author and contributor (see guest.ts); the texts themselves don't name anyone.
 * Guests get their own copy with versions 1 and 2 already analysed and saved; version 3
 * (the optimal one) is offered in the editor's help panel for them to try.
 */

export const SHOWCASE_TITLE = 'Two Sum: brute force to optimal';

export const SHOWCASE_DESCRIPTION =
  'Given a list of numbers and a target, return the indices of the two numbers that add up to the target. ' +
  'Version 1 (brute force) was analysed by the AI reviewer and saved, then improved and saved again as version 2. ' +
  'Open the editor and click the ? button to try the optimal version yourself.';

export const SHOWCASE_VERSIONS = {
  bruteForce: {
    label: 'Version 1: brute force',
    code: `def two_sum(nums, target):
    """Return the indices of the two numbers that add up to target."""
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []


print(two_sum([2, 7, 11, 15], 9))
`,
  },
  sortTwoPointers: {
    label: 'Version 2: sort + two pointers',
    code: `def two_sum(nums, target):
    """Return the indices of the two numbers that add up to target."""
    order = sorted(range(len(nums)), key=lambda i: nums[i])
    left, right = 0, len(order) - 1
    while left < right:
        total = nums[order[left]] + nums[order[right]]
        if total == target:
            return sorted([order[left], order[right]])
        if total < target:
            left += 1
        else:
            right -= 1
    return []


print(two_sum([2, 7, 11, 15], 9))
`,
  },
  hashMap: {
    label: 'Version 3: hash map (optimal)',
    code: `def two_sum(nums, target):
    """Return the indices of the two numbers that add up to target."""
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []


print(two_sum([2, 7, 11, 15], 9))
`,
  },
} as const;

/**
 * What the platform's AI reviewer (src/ai/flows/analyze-code-flow.ts, Gemini 2.5 Flash) returned for
 * versions 1 and 2 when they were analysed. Stored so every guest copy shows the same history.
 */
export const SHOWCASE_ANALYSES = {
  bruteForce: {
    timeComplexity: 'O(n^2)',
    spaceComplexity: 'O(1)',
    findings: [
      'Brute force with nested loops: quadratic time, which is slow for large inputs.',
      'A hash map of seen numbers would allow constant-time lookups and O(n) time.',
      'Correctly returns an empty list when no pair adds up to the target.',
    ],
  },
  sortTwoPointers: {
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    findings: [
      'Sorting the indices dominates the cost: O(n log n) time.',
      'Needs O(n) extra space for the sorted index list.',
      'A hash map solution keeps O(n) space but brings time down to O(n).',
    ],
  },
} as const;
