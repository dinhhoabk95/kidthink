export interface CatalogValidationIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}
