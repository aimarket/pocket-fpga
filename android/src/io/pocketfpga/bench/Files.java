package io.pocketfpga.bench;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** The files shared, read by the app they are shared with (and by it alone: not exported, a grant for each). */
public class Files extends ContentProvider {
  private File file(Uri u) throws FileNotFoundException {
    File f = new File(new File(getContext().getCacheDir(), "out"), new File(String.valueOf(u.getLastPathSegment())).getName());
    if (!f.isFile()) throw new FileNotFoundException();
    return f;
  }
  @Override public boolean onCreate() { return true; }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException { return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY); }
  @Override public Cursor query(Uri u, String[] cols, String s, String[] a, String order) {
    MatrixCursor c = new MatrixCursor(new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE });
    try { File f = file(u); c.addRow(new Object[] { f.getName(), f.length() }); } catch (FileNotFoundException e) { /* empty */ }
    return c;
  }
  @Override public String getType(Uri u) { return String.valueOf(u.getLastPathSegment()).endsWith(".json") ? "application/json" : "text/plain"; }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
