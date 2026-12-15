package search

func BinarySearch(items []int, target int) int {
	low := 0
	high := len(items) - 1

	for low <= high {
		mid := low + (high-low)/2
		switch {
		case items[mid] == target:
			return mid
		case items[mid] < target:
			low = mid + 1
		default:
			high = mid - 1
		}
	}

	return -1
}
