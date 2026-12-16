export function fizzbuzz(limit: number): string[] {
  const output: string[] = [];

  for (let value = 1; value <= limit; value += 1) {
    if (value % 15 === 0) output.push('FizzBuzz');
    else if (value % 3 === 0) output.push('Fizz');
    else if (value % 5 === 0) output.push('Buzz');
    else output.push(String(value));
  }

  return output;
}
