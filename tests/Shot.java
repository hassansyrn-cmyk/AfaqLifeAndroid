import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

// A phone screenshot, made small enough to read from the job log.
class Shot {
    public static void main(String[] args) throws Exception {
        var in = ImageIO.read(new File(args[0]));
        int w = 540, h = in.getHeight() * w / in.getWidth();
        var out = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        var g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.drawImage(in, 0, 0, w, h, null);
        g.dispose();
        ImageIO.write(out, "jpg", new File(args[1]));
    }
}
