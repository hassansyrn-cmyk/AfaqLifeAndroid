import java.io.File;
import javax.imageio.ImageIO;

// The fresh-install light theme has a large dark teal plan card.
// Exclude the app bar and bottom navigation, which can paint independently.
class HomeFrame {
    public static void main(String[] args) throws Exception {
        var frame = ImageIO.read(new File(args[0]));
        int w = frame.getWidth(), h = frame.getHeight(), count = 0;
        for (int y = h/4; y < h*4/5; y++) {
            for (int x = 0; x < w; x++) {
                int rgb = frame.getRGB(x, y);
                int r = rgb >> 16 & 255, g = rgb >> 8 & 255, b = rgb & 255;
                if (r < 65 && g > r+20 && g < 115 && b > r+15) count++;
            }
        }
        System.out.println("Plan pixels: " + count);
        if (count < w*h/25) System.exit(1);
    }
}
