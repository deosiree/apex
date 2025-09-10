/**
 * Minimal type declarations for spark-md5 to satisfy TypeScript.
 */
declare module "spark-md5" {
  export default class SparkMD5 {
    constructor();
    append(content: string | ArrayBuffer | Uint8Array): this;
    appendBinary(content: string): this;
    end(raw?: boolean): string;
    reset(): this;

    static hash(content: string, raw?: boolean): string;
    static hashBinary(content: string, raw?: boolean): string;

    static ArrayBuffer: {
      new (): {
        append(content: ArrayBuffer | Uint8Array): this;
        end(raw?: boolean): string;
        reset(): this;
      };
      hash(content: ArrayBuffer | Uint8Array, raw?: boolean): string;
    };
  }
}
