import { Skeleton } from "./skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  showActions?: boolean;
}

export function TableSkeleton({ rows = 5, columns = 6, showActions = true }: TableSkeletonProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {Array.from({ length: columns }).map((_, index) => (
            <TableHead key={index}>
              <Skeleton className="h-4 w-20" />
            </TableHead>
          ))}
          {showActions && (
            <TableHead className="w-[50px]">
              <Skeleton className="h-4 w-4" />
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <TableRow key={rowIndex}>
            {Array.from({ length: columns }).map((_, colIndex) => (
              <TableCell key={colIndex}>
                {colIndex === 0 ? (
                  <Skeleton className="h-4 w-32" />
                ) : colIndex === columns - 2 ? (
                  <Skeleton className="h-6 w-16 rounded-full" />
                ) : colIndex === columns - 1 ? (
                  <Skeleton className="h-6 w-12 rounded-full" />
                ) : (
                  <Skeleton className="h-4 w-24" />
                )}
              </TableCell>
            ))}
            {showActions && (
              <TableCell>
                <Skeleton className="h-8 w-8 rounded" />
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}